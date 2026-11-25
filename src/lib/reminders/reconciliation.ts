import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Durée au-delà de laquelle une relance restée "envoi_en_cours" est considérée
 * comme bloquée (process interrompu). Passé ce délai, on ne tente jamais un
 * renvoi : soit le fournisseur a déjà répondu, soit la ligne passe en
 * vérification manuelle.
 */
const ENVOI_BLOQUE_APRES_MS = 30 * 60 * 1000;

export type ResultatReconciliation = {
  rapportees: string[];
  aVerifier: string[];
};

type LigneBloquee = {
  id: string;
  provider_message_id: string | null;
  envoi_started_at: string | null;
};

/**
 * Remet en état les relances dont l'envoi a été interrompu.
 * Aucun email n'est envoyé ici : avec un provider_message_id l'envoi est
 * considéré parti, sinon la relance passe en vérification manuelle.
 */
export async function reconcilerRelancesBloquees(
  admin: SupabaseClient,
  companyId: string,
  maintenant: string
): Promise<ResultatReconciliation> {
  const resultat: ResultatReconciliation = { rapportees: [], aVerifier: [] };
  const seuil = Date.parse(maintenant) - ENVOI_BLOQUE_APRES_MS;

  const { data, error } = await admin
    .from("reminders")
    .select("id, provider_message_id, envoi_started_at")
    .eq("company_id", companyId)
    .eq("status", "envoi_en_cours");
  if (error) {
    throw new Error(
      `Lecture des envois bloqués impossible (${error.code ?? "inconnu"})`
    );
  }

  const lignes = (data ?? []) as unknown as LigneBloquee[];
  for (const ligne of lignes) {
    const brut = ligne.envoi_started_at;
    const instant = brut ? Date.parse(brut) : Number.NaN;
    if (!Number.isNaN(instant) && instant > seuil) continue;

    const rapportee =
      typeof ligne.provider_message_id === "string" &&
      ligne.provider_message_id.trim() !== "";
    const valeurs = rapportee
      ? { status: "envoyee", error_message: null }
      : {
          status: "a_verifier",
          error_message:
            "Envoi interrompu : vérifiez l'historique avant tout renvoi.",
        };

    const { data: modifiees, error: erreur } = await admin
      .from("reminders")
      .update(valeurs)
      .eq("id", ligne.id)
      .eq("company_id", companyId)
      .eq("status", "envoi_en_cours");
    if (erreur) {
      throw new Error(`Réconciliation impossible (${erreur.code ?? "inconnu"})`);
    }
    if (((modifiees as unknown[] | null)?.length ?? 0) === 0) continue;

    if (rapportee) resultat.rapportees.push(ligne.id);
    else resultat.aVerifier.push(ligne.id);
  }

  return resultat;
}
