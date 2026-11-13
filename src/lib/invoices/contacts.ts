import type { SupabaseClient } from "@supabase/supabase-js";

export type ContactTrouve = { id: string; email: string | null };

/** Cherche un client ou fournisseur par son nom, sans tenir compte des majuscules. */
export async function trouverContact(
  supabase: SupabaseClient,
  companyId: string,
  kind: string,
  nom: string
): Promise<ContactTrouve | null> {
  // Les caractères % et _ sont des jokers dans une recherche : on les neutralise.
  const motif = nom.replace(/[\\%_]/g, "\\$&");
  const { data } = await supabase
    .from("contacts")
    .select("id, email")
    .eq("company_id", companyId)
    .eq("kind", kind)
    .ilike("name", motif)
    .limit(1)
    .maybeSingle();
  return (data as ContactTrouve | null) ?? null;
}

/** Retrouve le contact du même nom, ou le crée. Met à jour son email si on en donne un. */
export async function obtenirContact(
  supabase: SupabaseClient,
  companyId: string,
  kind: string,
  nom: string,
  email: string | null
): Promise<ContactTrouve | null> {
  let contact = await trouverContact(supabase, companyId, kind, nom);

  if (!contact) {
    const { data, error } = await supabase
      .from("contacts")
      .insert({ company_id: companyId, kind, name: nom, email })
      .select("id, email")
      .single();

    if (error) {
      // Deux envois simultanés : l'autre a déjà créé ce contact, on le récupère.
      if (error.code === "23505") {
        contact = await trouverContact(supabase, companyId, kind, nom);
      }
      if (!contact) {
        console.error("Erreur création contact :", error.code);
        return null;
      }
    } else {
      contact = data as ContactTrouve;
    }
  } else if (email && email !== contact.email) {
    // La dernière adresse saisie fait foi.
    await supabase.from("contacts").update({ email }).eq("id", contact.id);
  }

  return contact;
}