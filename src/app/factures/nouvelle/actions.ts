"use server";

import { createClient } from "@/lib/supabase/server";
import {
  validateInvoiceInput,
  type InvoiceErrors,
} from "@/lib/invoices/validation";

export type EtatFormulaire = {
  ok: boolean;
  message: string;
  errors: InvoiceErrors;
  values: Record<string, string>;
  envoi: number;
};

const CHAMPS = [
  "direction",
  "contactName",
  "contactEmail",
  "number",
  "amount",
  "dueDate",
  "issueDate",
] as const;

type Supabase = Awaited<ReturnType<typeof createClient>>;
type Contact = { id: string; email: string | null };

function echec(
  envoi: number,
  message: string,
  values: Record<string, string>,
  errors: InvoiceErrors = {}
): EtatFormulaire {
  return { ok: false, message, errors, values, envoi };
}

async function trouverContact(
  supabase: Supabase,
  companyId: string,
  kind: string,
  nom: string
): Promise<Contact | null> {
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
  return (data as Contact | null) ?? null;
}

export async function creerFacture(
  precedent: EtatFormulaire,
  formData: FormData
): Promise<EtatFormulaire> {
  const envoi = precedent.envoi + 1;

  const brut: Record<string, string> = {};
  for (const cle of CHAMPS) {
    const valeur = formData.get(cle);
    brut[cle] = typeof valeur === "string" ? valeur : "";
  }

  const validation = validateInvoiceInput(brut);
  if (!validation.ok) {
    return echec(envoi, "Corrigez les champs signalés en rouge.", brut, validation.errors);
  }
  const v = validation.value;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return echec(envoi, "Votre session a expiré. Reconnectez-vous puis réessayez.", brut);
  }

  const { data: company } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  if (!company) {
    return echec(envoi, "Votre entreprise est introuvable. Contactez le support.", brut);
  }

  const kind = v.direction === "a_encaisser" ? "client" : "fournisseur";

  let contact = await trouverContact(supabase, company.id, kind, v.contactName);

  if (!contact) {
    const { data, error } = await supabase
      .from("contacts")
      .insert({
        company_id: company.id,
        kind,
        name: v.contactName,
        email: v.contactEmail,
      })
      .select("id, email")
      .single();

    if (error) {
      // Deux envois simultanés : l'autre a déjà créé ce contact, on le récupère.
      if (error.code === "23505") {
        contact = await trouverContact(supabase, company.id, kind, v.contactName);
      }
      if (!contact) {
        console.error("Erreur création contact :", error.code);
        return echec(envoi, "L'enregistrement a échoué. Réessayez dans un instant.", brut);
      }
    } else {
      contact = data as Contact;
    }
  } else if (v.contactEmail && v.contactEmail !== contact.email) {
    // La dernière adresse saisie fait foi.
    await supabase
      .from("contacts")
      .update({ email: v.contactEmail })
      .eq("id", contact.id);
  }

  const { error } = await supabase.from("invoices").insert({
    company_id: company.id,
    contact_id: contact.id,
    direction: v.direction,
    number: v.number,
    amount_cents: v.amountCents,
    due_date: v.dueDate,
    issue_date: v.issueDate,
  });

  if (error) {
    if (error.code === "23505") {
      return echec(envoi, "Cette facture est déjà enregistrée.", brut, {
        number: "Une facture avec ce numéro existe déjà pour ce client ou fournisseur.",
      });
    }
    console.error("Erreur enregistrement facture :", error.code);
    return echec(envoi, "L'enregistrement a échoué. Réessayez dans un instant.", brut);
  }

  return {
    ok: true,
    message: "Facture enregistrée.",
    errors: {},
    values: {},
    envoi,
  };
}