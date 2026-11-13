"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { estUuid } from "@/lib/uuid";
import {
  validateInvoiceInput,
  type InvoiceErrors,
} from "@/lib/invoices/validation";
import { obtenirContact } from "@/lib/invoices/contacts";
import { peutSupprimerFacture } from "@/lib/invoices/suppression";

export type EtatModification = {
  message: string;
  errors: InvoiceErrors;
  values: Record<string, string>;
  envoi: number;
};

export type ResultatSuppression = { ok: boolean; message: string };

const CHAMPS = [
  "contactName",
  "contactEmail",
  "number",
  "amount",
  "dueDate",
  "issueDate",
] as const;

function echec(
  envoi: number,
  message: string,
  values: Record<string, string>,
  errors: InvoiceErrors = {}
): EtatModification {
  return { message, errors, values, envoi };
}

export async function modifierFacture(
  precedent: EtatModification,
  formData: FormData
): Promise<EtatModification> {
  const envoi = precedent.envoi + 1;

  const brut: Record<string, string> = {};
  for (const cle of CHAMPS) {
    const valeur = formData.get(cle);
    brut[cle] = typeof valeur === "string" ? valeur : "";
  }

  const idBrut = formData.get("facture");
  if (!estUuid(idBrut)) return echec(envoi, "Facture introuvable.", brut);

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return echec(envoi, "Votre session a expiré. Reconnectez-vous puis réessayez.", brut);
  }

  // La protection RLS limite cette lecture aux factures de l'entreprise connectée.
  const { data } = await supabase
    .from("invoices")
    .select("id, company_id, direction, status")
    .eq("id", idBrut)
    .maybeSingle();
  const facture = data as {
    id: string;
    company_id: string;
    direction: string;
    status: string;
  } | null;

  if (!facture) return echec(envoi, "Facture introuvable.", brut);
  if (facture.status !== "a_payer") {
    return echec(envoi, "Cette facture est payée : elle ne peut plus être modifiée.", brut);
  }

  // Le type (à encaisser ou à payer) vient de la base, jamais du formulaire.
  const validation = validateInvoiceInput({ ...brut, direction: facture.direction });
  if (!validation.ok) {
    return echec(envoi, "Corrigez les champs signalés en rouge.", brut, validation.errors);
  }
  const v = validation.value;

  const kind = v.direction === "a_encaisser" ? "client" : "fournisseur";
  const contact = await obtenirContact(
    supabase,
    facture.company_id,
    kind,
    v.contactName,
    v.contactEmail
  );
  if (!contact) {
    return echec(envoi, "L'enregistrement a échoué. Réessayez dans un instant.", brut);
  }

  const { data: modifiees, error } = await supabase
    .from("invoices")
    .update({
      contact_id: contact.id,
      number: v.number,
      amount_cents: v.amountCents,
      due_date: v.dueDate,
      issue_date: v.issueDate,
    })
    .eq("id", facture.id)
    .eq("status", "a_payer")
    .select("id");

  if (error) {
    if (error.code === "23505") {
      return echec(envoi, "Cette facture existe déjà.", brut, {
        number: "Une facture avec ce numéro existe déjà pour ce client ou fournisseur.",
      });
    }
    console.error("Erreur modification facture :", error.code);
    return echec(envoi, "L'enregistrement a échoué. Réessayez dans un instant.", brut);
  }

  if (!modifiees || modifiees.length === 0) {
    return echec(
      envoi,
      "Cette facture n'est plus modifiable : elle vient d'être payée ou supprimée.",
      brut
    );
  }

  revalidatePath("/factures");
  revalidatePath("/");
  redirect("/factures");
}

export async function supprimerFacture(
  invoiceId: string
): Promise<ResultatSuppression> {
  if (!estUuid(invoiceId)) return { ok: false, message: "Facture introuvable." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return {
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous puis réessayez.",
    };
  }

  const { data: facture } = await supabase
    .from("invoices")
    .select("id")
    .eq("id", invoiceId)
    .maybeSingle();
  if (!facture) return { ok: false, message: "Facture introuvable." };

  const { data: relances, error: erreurRelances } = await supabase
    .from("reminders")
    .select("status")
    .eq("invoice_id", invoiceId);
  if (erreurRelances) {
    console.error("Erreur lecture relances :", erreurRelances.code);
    return {
      ok: false,
      message: "La suppression a échoué. Réessayez dans un instant.",
    };
  }

  const statuts = (relances ?? []).map((r) => (r as { status: string }).status);
  if (!peutSupprimerFacture(statuts)) {
    return {
      ok: false,
      message:
        "Un message a déjà été envoyé (ou est en cours d'envoi) pour cette facture : elle ne peut pas être supprimée, afin de garder l'historique. Si elle est réglée, utilisez « Déjà payée ».",
    };
  }

  // Les relances en attente de cette facture sont supprimées avec elle.
  const { data, error } = await supabase
    .from("invoices")
    .delete()
    .eq("id", invoiceId)
    .select("id");
  if (error) {
    console.error("Erreur suppression facture :", error.code);
    return {
      ok: false,
      message: "La suppression a échoué. Réessayez dans un instant.",
    };
  }
  if (!data || data.length === 0) {
    return { ok: false, message: "Cette facture n'existe plus." };
  }

  revalidatePath("/factures");
  revalidatePath("/");
  return { ok: true, message: "Facture supprimée." };
}