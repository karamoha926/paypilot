import type { SupabaseClient } from "@supabase/supabase-js";
import { envoyerEmail, lireConfigEnvoi } from "@/lib/email/envoi";
import type { InvoiceStatus } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import { construireRecap, type DonneesRecap } from "./recap";
import {
  assemblerDonneesRecap,
  type FactureRecap,
  type RelanceEnAttente,
} from "./recap-donnees";

/**
 * Envoi du récapitulatif du matin, entreprise par entreprise.
 * Connexion administrateur : CHAQUE requête est restreinte à une entreprise.
 * Le récapitulatif est réservé AVANT l'envoi (statut "envoi_en_cours"),
 * donc il ne peut jamais partir deux fois.
 */

const TAILLE_PAGE = 1000;

type Reponse = { data: unknown[] | null; error: { code?: string } | null };
type Contact = { name: string };
type LigneFacture = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  contacts: Contact | Contact[] | null;
};
type LigneRelance = {
  id: string;
  invoice_id: string;
  step: string;
  scheduled_for: string;
  status: string;
};

export type ResumeRecaps = {
  aTraiter: number;
  envoyes: number;
  sansObjet: number;
  ignores: number;
  echecs: number;
};

type Issue = "envoye" | "sans_objet" | "ignore" | "echec";

const estDirection = (v: string): v is Direction =>
  v === "a_encaisser" || v === "a_payer";
const estStatut = (v: string): v is InvoiceStatus =>
  v === "a_payer" || v === "payee";

async function lireTout(
  demander: (debut: number, fin: number) => PromiseLike<Reponse>
): Promise<unknown[]> {
  const lignes: unknown[] = [];
  for (let debut = 0; ; debut += TAILLE_PAGE) {
    const { data, error } = await demander(debut, debut + TAILLE_PAGE - 1);
    if (error) {
      throw new Error(`Lecture impossible (${error.code ?? "inconnu"})`);
    }
    const page = data ?? [];
    lignes.push(...page);
    if (page.length < TAILLE_PAGE) break;
  }
  return lignes;
}

async function noter(
  admin: SupabaseClient,
  runId: string,
  valeurs: Record<string, unknown>
): Promise<void> {
  const { error } = await admin
    .from("daily_runs")
    .update(valeurs)
    .eq("id", runId);
  if (error) {
    console.error("Erreur d'enregistrement du récapitulatif :", error.code);
  }
}

async function chargerDonnees(
  admin: SupabaseClient,
  companyId: string,
  today: string,
  lien: string
): Promise<{ recap: DonneesRecap; destinataire: string | null }> {
  const { data: entreprise, error } = await admin
    .from("companies")
    .select("name, owner_id")
    .eq("id", companyId)
    .maybeSingle();
  if (error || !entreprise) {
    throw new Error(`Entreprise introuvable (${error?.code ?? "absente"})`);
  }

  const proprietaire = await admin.auth.admin.getUserById(
    entreprise.owner_id as string
  );
  if (proprietaire.error) {
    throw new Error("Propriétaire introuvable.");
  }
  const destinataire = proprietaire.data.user?.email ?? null;

  const lignesFactures = (await lireTout((debut, fin) =>
    admin
      .from("invoices")
      .select("id, direction, number, amount_cents, due_date, status, contacts(name)")
      .eq("company_id", companyId)
      .eq("status", "a_payer")
      .order("id")
      .range(debut, fin)
  )) as LigneFacture[];

  const factures: FactureRecap[] = [];
  for (const l of lignesFactures) {
    if (!estDirection(l.direction) || !estStatut(l.status)) continue;
    const contact = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
    factures.push({
      id: l.id,
      direction: l.direction,
      number: l.number,
      amountCents: l.amount_cents,
      dueDate: l.due_date,
      status: l.status,
      contactName: contact?.name ?? null,
    });
  }

  const lignesRelances = (await lireTout((debut, fin) =>
    admin
      .from("reminders")
      .select("id, invoice_id, step, scheduled_for, status")
      .eq("company_id", companyId)
      .in("status", ["a_valider", "a_verifier"])
      .order("id")
      .range(debut, fin)
  )) as LigneRelance[];

  const relancesEnAttente: RelanceEnAttente[] = lignesRelances.map((r) => ({
    id: r.id,
    invoiceId: r.invoice_id,
    step: r.step,
    scheduledFor: r.scheduled_for,
    status: r.status,
  }));

  return {
    recap: assemblerDonneesRecap({
      entreprise: (entreprise.name as string) ?? "Mon entreprise",
      lien,
      today,
      factures,
      relancesEnAttente,
    }),
    destinataire,
  };
}

async function envoyerRecapEntreprise(
  admin: SupabaseClient,
  runId: string,
  companyId: string,
  today: string
): Promise<Issue> {
  // Réservation atomique : un seul appel peut passer de a_envoyer/echec à envoi_en_cours.
  const reservation = await admin
    .from("daily_runs")
    .update({ recap_status: "envoi_en_cours" })
    .eq("id", runId)
    .eq("status", "termine")
    .in("recap_status", ["a_envoyer", "echec"])
    .select("id");
  if (reservation.error) {
    throw new Error(
      `Réservation du récapitulatif impossible (${reservation.error.code ?? "inconnu"})`
    );
  }
  if (!reservation.data || reservation.data.length === 0) return "ignore";

  try {
    const lien = process.env.APP_URL?.trim();
    if (!lien) throw new Error("Le réglage APP_URL est manquant.");

    const { recap, destinataire } = await chargerDonnees(
      admin,
      companyId,
      today,
      lien
    );
    const email = construireRecap(recap);
    if (!email) {
      await noter(admin, runId, { recap_status: "non_necessaire" });
      return "sans_objet";
    }
    if (!destinataire) {
      throw new Error("L'adresse email du propriétaire est introuvable.");
    }

    const resultat = await envoyerEmail(
      {
        to: destinataire,
        subject: email.subject,
        text: email.text,
        html: email.html,
        replyTo: null,
        // Même clé à chaque nouvel essai : un doublon est évité si le service la reconnaît.
        idempotencyKey: `recap-${runId}`,
      },
      lireConfigEnvoi()
    );

    if (resultat.ok) {
      await noter(admin, runId, {
        recap_status: "envoye",
        recap_message_id: resultat.id,
        error_message: null,
      });
      return "envoye";
    }

    await noter(admin, runId, {
      recap_status: "echec",
      error_message: `Récapitulatif : ${resultat.message}`.slice(0, 400),
    });
    return "echec";
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : "Erreur inconnue";
    // Un message ne contient jamais de nom, d'email ni de montant.
    console.error("Échec du récapitulatif pour une entreprise :", message.slice(0, 200));
    await noter(admin, runId, {
      recap_status: "echec",
      error_message: `Récapitulatif : ${message}`.slice(0, 400),
    });
    return "echec";
  }
}

/** Envoie (ou réessaie) les récapitulatifs du jour. */
export async function envoyerRecapsDuJour(
  admin: SupabaseClient,
  today: string
): Promise<ResumeRecaps> {
  const runs = (await lireTout((debut, fin) =>
    admin
      .from("daily_runs")
      .select("id, company_id")
      .eq("run_date", today)
      .eq("status", "termine")
      .in("recap_status", ["a_envoyer", "echec"])
      .order("id")
      .range(debut, fin)
  )) as { id: string; company_id: string }[];

  const resume: ResumeRecaps = {
    aTraiter: runs.length,
    envoyes: 0,
    sansObjet: 0,
    ignores: 0,
    echecs: 0,
  };

  for (const run of runs) {
    try {
      const issue = await envoyerRecapEntreprise(
        admin,
        run.id,
        run.company_id,
        today
      );
      if (issue === "envoye") resume.envoyes += 1;
      else if (issue === "sans_objet") resume.sansObjet += 1;
      else if (issue === "ignore") resume.ignores += 1;
      else resume.echecs += 1;
    } catch (erreur) {
      resume.echecs += 1;
      console.error(
        "Erreur de récapitulatif :",
        erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
      );
    }
  }

  return resume;
}