"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { validerPrenom } from "@/lib/compte/prenom";

export type EtatPrenom = {
  message: string;
  ok: boolean;
  envoi: number;
  valeur: string | null;
};

export async function enregistrerPrenom(
  precedent: EtatPrenom,
  formData: FormData
): Promise<EtatPrenom> {
  const envoi = precedent.envoi + 1;
  const saisie = formData.get("prenom");

  const controle = validerPrenom(saisie);
  if (!controle.ok) {
    return {
      message: controle.message,
      ok: false,
      envoi,
      valeur: typeof saisie === "string" ? saisie : null,
    };
  }

  // L'identité vient de la session vérifiée, jamais du formulaire.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return {
      message: "Votre session a expiré. Reconnectez-vous puis réessayez.",
      ok: false,
      envoi,
      valeur: controle.valeur,
    };
  }

  const { error } = await supabase.auth.updateUser({
    data: { first_name: controle.valeur },
  });
  if (error) {
    console.error("Erreur d'enregistrement du prénom :", error.code ?? "inconnue");
    return {
      message: "L’enregistrement a échoué. Réessayez dans un instant.",
      ok: false,
      envoi,
      valeur: controle.valeur,
    };
  }

  // La salutation, la barre latérale et le tableau de bord se mettent à jour.
  revalidatePath("/", "layout");
  return {
    message: controle.valeur === "" ? "Prénom supprimé." : "Prénom enregistré.",
    ok: true,
    envoi,
    valeur: controle.valeur,
  };
}