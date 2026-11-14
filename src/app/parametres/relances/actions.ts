"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MODELES_PAR_DEFAUT, type Modele } from "@/lib/reminders/modeles";
import {
  estPalierClient,
  validerModele,
  type ErreursModele,
} from "@/lib/reminders/personnalisation";

export type ValeursPalier = { subject: string; body: string; enabled: boolean };

export type EtatPalier = {
  ok: boolean;
  message: string;
  errors: ErreursModele;
  values: ValeursPalier | null;
  envoi: number;
};

export async function enregistrerPalier(
  precedent: EtatPalier,
  formData: FormData
): Promise<EtatPalier> {
  const envoi = precedent.envoi + 1;
  const echec = (
    message: string,
    values: ValeursPalier | null = null,
    errors: ErreursModele = {}
  ): EtatPalier => ({ ok: false, message, errors, values, envoi });

  const step = formData.get("step");
  if (!estPalierClient(step)) return echec("Ce palier n'existe pas.");

  const subjectBrut = formData.get("subject");
  const bodyBrut = formData.get("body");
  const saisie: ValeursPalier = {
    subject: typeof subjectBrut === "string" ? subjectBrut : "",
    body: typeof bodyBrut === "string" ? bodyBrut : "",
    enabled: formData.get("enabled") === "on",
  };
  const reinitialiser = formData.get("action") === "reset";

  let modele: Modele;
  if (reinitialiser) {
    modele = MODELES_PAR_DEFAUT[step];
  } else {
    const validation = validerModele(saisie);
    if (!validation.ok) {
      return echec("Corrigez les champs signalés en rouge.", saisie, validation.errors);
    }
    modele = validation.value;
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return echec("Votre session a expiré. Reconnectez-vous puis réessayez.", saisie);
  }

  const { data: entreprise } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  if (!entreprise) {
    return echec("Votre entreprise est introuvable. Contactez le support.", saisie);
  }

  // La protection RLS limite cette écriture à l'entreprise de l'utilisateur connecté.
  const { error } = await supabase.from("email_templates").upsert(
    {
      company_id: entreprise.id,
      step,
      subject: modele.subject,
      body: modele.body,
      enabled: saisie.enabled,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "company_id,step" }
  );

  if (error) {
    console.error("Erreur d'enregistrement du modèle :", error.code);
    return echec("L'enregistrement a échoué. Réessayez dans un instant.", saisie);
  }

  revalidatePath("/parametres/relances");
  return {
    ok: true,
    message: reinitialiser
      ? "Texte par défaut rétabli."
      : "Réglages enregistrés.",
    errors: {},
    values: null,
    envoi,
  };
}