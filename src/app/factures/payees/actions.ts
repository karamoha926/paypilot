"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { estUuid } from "@/lib/uuid";
import { getInvoiceTiming, todayInParis } from "@/lib/invoices/dates";
import { relanceARestaurer } from "@/lib/reminders/restauration";

export type ResultatReouverture = { ok: boolean; message: string };

export async function remettreAPayer(
  invoiceId: string
): Promise<ResultatReouverture> {
  if (!estUuid(invoiceId)) return { ok: false, message: "Facture introuvable." };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return {
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous puis réessayez.",
    };
  }

  // La protection RLS limite cette modification aux factures de l'entreprise
  // connectée. Le filtre sur le statut évite un double traitement.
  const { data, error } = await supabase
    .from("invoices")
    .update({ status: "a_payer", paid_at: null })
    .eq("id", invoiceId)
    .eq("status", "payee")
    .select("id, direction, due_date");

  if (error) {
    console.error("Erreur remise à payer :", error.code);
    return {
      ok: false,
      message: "L'enregistrement a échoué. Réessayez dans un instant.",
    };
  }

  if (!data || data.length === 0) {
    revalidatePath("/factures/payees");
    return {
      ok: false,
      message: "Cette facture n'est plus marquée comme payée.",
    };
  }

  const facture = data[0] as { id: string; direction: string; due_date: string };

  // Facture à encaisser : on remet "à valider" la relance annulée par le paiement
  // qui correspond à la situation d'aujourd'hui.
  if (facture.direction === "a_encaisser") {
    const { data: relances, error: erreurRelances } = await supabase
      .from("reminders")
      .select("id, step, status")
      .eq("invoice_id", invoiceId)
      .eq("status", "annulee");

    if (erreurRelances) {
      console.error("Erreur lecture relances :", erreurRelances.code);
    } else {
      const timing = getInvoiceTiming(
        { status: "a_payer", dueDate: facture.due_date },
        todayInParis()
      );
      const aRestaurer = relanceARestaurer(
        timing,
        (relances ?? []) as { id: string; step: string; status: string }[]
      );
      if (aRestaurer) {
        const { error: erreurRestauration } = await supabase
          .from("reminders")
          .update({ status: "a_valider", error_message: null })
          .eq("id", aRestaurer)
          .eq("status", "annulee");
        if (erreurRestauration) {
          console.error("Erreur restauration relance :", erreurRestauration.code);
        }
      }
    }
  }

  revalidatePath("/factures");
  revalidatePath("/factures/payees");
  revalidatePath("/");
  return { ok: true, message: "Facture remise à payer." };
}