import type { SupabaseClient } from "@supabase/supabase-js";
import type { Modele, PalierClient } from "./modeles";
import { modeleEffectif, type LigneModele } from "./personnalisation";

/**
 * Charge le modèle à utiliser pour un palier : celui de l'entreprise connectée
 * (la protection RLS ne laisse voir que le sien), sinon celui par défaut.
 * Renvoie null en cas d'erreur, pour ne jamais envoyer un texte différent de l'aperçu.
 */
export async function chargerModele(
  supabase: SupabaseClient,
  palier: PalierClient
): Promise<Modele | null> {
  const { data, error } = await supabase
    .from("email_templates")
    .select("step, subject, body, enabled")
    .eq("step", palier)
    .maybeSingle();

  if (error) {
    console.error("Erreur de chargement du modèle :", error.code);
    return null;
  }
  return modeleEffectif(palier, data ? [data as LigneModele] : []).modele;
}