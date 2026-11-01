"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ResultatPaiement = { ok: boolean; message: string };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function marquerPayee(
  invoiceId: string
): Promise<ResultatPaiement> {
  if (typeof invoiceId !== "string" || !UUID.test(invoiceId)) {
    return { ok: false, message: "Facture introuvable." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return {
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous puis réessayez.",
    };
  }

  // La protection RLS limite cette modification aux factures de l'entreprise
  // de l'utilisateur connecté. Le filtre sur le statut évite un double traitement.
  const { data, error } = await supabase
    .from("invoices")
    .update({ status: "payee", paid_at: new Date().toISOString() })
    .eq("id", invoiceId)
    .eq("status", "a_payer")
    .select("id");

  if (error) {
    console.error("Erreur paiement facture :", error.code);
    return {
      ok: false,
      message: "L'enregistrement a échoué. Réessayez dans un instant.",
    };
  }

  if (!data || data.length === 0) {
    revalidatePath("/factures");
    return {
      ok: false,
      message:
        "Cette facture n'est plus à payer : elle est déjà marquée comme payée ou n'existe plus.",
    };
  }

  // Une facture payée ne doit plus être relancée : on annule les relances
  // qui attendaient encore une validation.
  const { error: erreurRelances } = await supabase
    .from("reminders")
    .update({ status: "annulee" })
    .eq("invoice_id", invoiceId)
    .eq("status", "a_valider");
  if (erreurRelances) {
    console.error("Erreur annulation relances :", erreurRelances.code);
  }

  revalidatePath("/factures");
  revalidatePath("/");
  return { ok: true, message: "Facture marquée comme payée." };
}