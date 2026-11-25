"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { estUuid } from "@/lib/uuid";
import { getInvoiceTiming, todayInParis } from "@/lib/invoices/dates";
import { MODELES_PAR_DEFAUT, rendreEmail } from "@/lib/reminders/modeles";
import { palierSuggere } from "@/lib/reminders/palier";
import { chargerModele } from "@/lib/reminders/modele-entreprise";
import { envoyerEmail, lireConfigEnvoi } from "@/lib/email/envoi";
import { reconcilerRelancesBloquees } from "@/lib/reminders/reconciliation";

export type ResultatRelance = { ok: boolean; message: string };

type Contact = { name: string; email: string | null };
type LigneFacture = {
  id: string;
  company_id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  contacts: Contact | Contact[] | null;
};

const refus = (message: string): ResultatRelance => ({ ok: false, message });
const ECHEC_ENREGISTREMENT =
  "L'enregistrement a échoué. Réessayez dans un instant.";

export async function envoyerRelance(
  invoiceId: string,
  maintenant: string = new Date().toISOString()
): Promise<ResultatRelance> {
  if (!estUuid(invoiceId)) return refus("Facture introuvable.");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return refus("Votre session a expiré. Reconnectez-vous puis réessayez.");
  }

  // La protection RLS limite toutes ces lectures et écritures
  // aux données de l'entreprise de l'utilisateur connecté.
  const { data } = await supabase
    .from("invoices")
    .select(
      "id, company_id, direction, number, amount_cents, due_date, status, contacts(name, email)"
    )
    .eq("id", invoiceId)
    .maybeSingle();

  const facture = data as unknown as LigneFacture | null;
  if (!facture) return refus("Facture introuvable.");
  if (facture.direction !== "a_encaisser") {
    return refus("Les factures fournisseurs ne donnent pas lieu à une relance.");
  }
  if (facture.status !== "a_payer") {
    return refus("Cette facture est déjà payée : aucune relance n'est possible.");
  }

  const aujourdhui = todayInParis();
  const timing = getInvoiceTiming(
    { status: "a_payer", dueDate: facture.due_date },
    aujourdhui
  );
  const palier = palierSuggere(timing);
  if (!palier) return refus("Il est trop tôt pour relancer cette facture.");

  const contact = Array.isArray(facture.contacts)
    ? facture.contacts[0]
    : facture.contacts;
  if (!contact?.email) {
    return refus("Enregistrez d'abord l'adresse email du client.");
  }

  const { data: entreprise } = await supabase
    .from("companies")
    .select("name")
    .eq("owner_id", auth.user.id)
    .maybeSingle();

  const modele = await chargerModele(supabase, palier);
  if (!modele) {
    return refus(
      "Impossible de charger votre modèle de message. Réessayez dans un instant."
    );
  }

  const email = rendreEmail(modele, {
    client: contact.name,
    montantCents: facture.amount_cents,
    numero: facture.number,
    dueDate: facture.due_date,
    entreprise: entreprise?.name ?? "Mon entreprise",
  });

  try {
    await reconcilerRelancesBloquees(supabase, facture.company_id, maintenant);
  } catch (erreur) {
    console.error(
      "Vérification des envois interrompus :",
      erreur instanceof Error ? erreur.message : "inconnue"
    );
    return refus(
      "La vérification des envois interrompus a échoué. Aucun message n'a été envoyé."
    );
  }

  const config = lireConfigEnvoi();
  const estTest = config.mode === "test";

  // ÉTAPE 1 : réserver la relance (verrou contre le double envoi).
  // La base garantit une seule relance par facture et par palier.
  let relanceId: string;
  let nouvelleTentative = false;

  const insertion = await supabase
    .from("reminders")
    .insert({
      company_id: facture.company_id,
      invoice_id: facture.id,
      step: palier,
      status: "envoi_en_cours",
      envoi_started_at: maintenant,
      scheduled_for: aujourdhui,
      to_email: contact.email,
      subject: email.subject,
      is_test: estTest,
    })
    .select("id")
    .single();

  if (!insertion.error) {
    relanceId = insertion.data.id as string;
  } else if (insertion.error.code === "23505") {
    // Une relance existe déjà : on ne la reprend que si elle a échoué,
    // a été annulée ou attendait une validation. Cette mise à jour est atomique.
    const reprise = await supabase
      .from("reminders")
      .update({
        status: "envoi_en_cours",
        to_email: contact.email,
        subject: email.subject,
        is_test: estTest,
        error_message: null,
        provider_message_id: null,
        sent_at: null,
        envoi_started_at: maintenant,
        scheduled_for: aujourdhui,
      })
      .eq("invoice_id", facture.id)
      .eq("step", palier)
      .in("status", ["a_valider", "echec", "annulee"])
      .select("id");

    if (reprise.error) {
      console.error("Erreur reprise relance :", reprise.error.code);
      return refus(ECHEC_ENREGISTREMENT);
    }

    if (!reprise.data || reprise.data.length === 0) {
      const { data: existante } = await supabase
        .from("reminders")
        .select("status")
        .eq("invoice_id", facture.id)
        .eq("step", palier)
        .maybeSingle();
      const statut = (existante as { status?: string } | null)?.status;
      if (statut === "envoyee") return refus("Cette relance a déjà été envoyée.");
      if (statut === "a_verifier") {
        return refus(
          "Cette relance doit être vérifiée manuellement avant tout renvoi."
        );
      }
      if (statut === "envoi_en_cours") {
        return refus(
          "Un envoi est déjà en cours pour cette relance. Ne renvoyez pas sans vérifier l'historique."
        );
      }
      return refus("Cette relance ne peut pas être envoyée pour le moment.");
    }

    relanceId = reprise.data[0].id as string;
    nouvelleTentative = true;
  } else {
    console.error("Erreur réservation relance :", insertion.error.code);
    return refus(ECHEC_ENREGISTREMENT);
  }

  // ÉTAPE 2 : la facture a-t-elle été payée entre-temps ?
  const { data: fraiche } = await supabase
    .from("invoices")
    .select("status")
    .eq("id", facture.id)
    .maybeSingle();
  if (!fraiche || (fraiche as { status: string }).status !== "a_payer") {
    await supabase
      .from("reminders")
      .update({ status: "annulee", error_message: "Facture payée avant l'envoi." })
      .eq("id", relanceId);
    revalidatePath("/factures/relance");
    return refus(
      "Cette facture vient d'être marquée comme payée : la relance n'a pas été envoyée."
    );
  }

  // ÉTAPE 3 : l'envoi réel (en mode test, vers l'adresse de test uniquement).
  const resultat = await envoyerEmail(
    {
      to: contact.email,
      subject: email.subject,
      text: email.text,
      html: email.html,
      replyTo: auth.user.email ?? null,
      // Une reprise après échec utilise une nouvelle clé pour ne pas rejouer l'ancienne erreur.
      idempotencyKey: nouvelleTentative ? `${relanceId}-${Date.now()}` : relanceId,
    },
    config
  );

  // ÉTAPE 4 : enregistrer le résultat dans l'historique.
  if (resultat.ok) {
    const { error } = await supabase
      .from("reminders")
      .update({
        status: "envoyee",
        sent_at: new Date().toISOString(),
        provider_message_id: resultat.id,
        error_message: null,
      })
      .eq("id", relanceId);
    revalidatePath("/factures/relance");

    if (error) {
      console.error("Erreur historique relance :", error.code);
      return {
        ok: true,
        message:
          "Le message est parti, mais l'historique n'a pas pu être mis à jour. Ne le renvoyez pas.",
      };
    }
    return {
      ok: true,
      message: estTest
        ? "Relance envoyée en mode test à votre adresse de test. Le client n'a rien reçu."
        : `Relance envoyée à ${contact.email}.`,
    };
  }

  const { error } = await supabase
    .from("reminders")
    .update({ status: "echec", error_message: resultat.message.slice(0, 300) })
    .eq("id", relanceId);
  if (error) console.error("Erreur enregistrement échec :", error.code);
  revalidatePath("/factures/relance");
  return refus(resultat.message);
}