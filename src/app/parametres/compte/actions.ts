"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { confirmationSuppressionValide } from "@/lib/compte/suppression";

export type EtatSuppression = { message: string; envoi: number };

export async function supprimerMonCompte(
  precedent: EtatSuppression,
  formData: FormData
): Promise<EtatSuppression> {
  const envoi = precedent.envoi + 1;
  const echec = (message: string): EtatSuppression => ({ message, envoi });

  if (!confirmationSuppressionValide(formData.get("confirmation"))) {
    return echec("Tapez le mot SUPPRIMER pour confirmer.");
  }

  // L'identité vient de la session vérifiée, jamais du formulaire.
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return echec("Votre session a expiré. Reconnectez-vous puis réessayez.");
  }

  let reussi = false;
  try {
    const admin = createAdminClient();

    const { data: entreprise, error: erreurLecture } = await admin
      .from("companies")
      .select("id")
      .eq("owner_id", auth.user.id)
      .maybeSingle();
    if (erreurLecture) {
      throw new Error(`Lecture impossible (${erreurLecture.code ?? "inconnu"})`);
    }

    if (entreprise) {
      // Les factures d'abord (elles référencent les clients), puis les clients.
      // Les relances partent avec leurs factures.
      const factures = await admin
        .from("invoices")
        .delete()
        .eq("company_id", entreprise.id);
      if (factures.error) {
        throw new Error(`Suppression des factures impossible (${factures.error.code ?? "inconnu"})`);
      }

      const contacts = await admin
        .from("contacts")
        .delete()
        .eq("company_id", entreprise.id);
      if (contacts.error) {
        throw new Error(`Suppression des clients impossible (${contacts.error.code ?? "inconnu"})`);
      }
    }

    // Le compte : l'entreprise, les réglages et l'historique partent avec lui.
    const { error } = await admin.auth.admin.deleteUser(auth.user.id);
    if (error) throw new Error("Suppression du compte impossible.");
    reussi = true;
  } catch (erreur) {
    console.error(
      "Erreur de suppression de compte :",
      erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
    );
  }

  if (!reussi) {
    return echec(
      "La suppression a échoué. Une partie de vos données a peut-être déjà été supprimée : réessayez, ou contactez-nous."
    );
  }

  try {
    await supabase.auth.signOut();
  } catch {
    // Sans conséquence : le compte n'existe plus, la session ne vaut plus rien.
  }
  redirect("/compte-supprime");
}