import type { SupabaseClient } from "@supabase/supabase-js";
import {
  planifierJournee,
  type FacturePlan,
  type PlanJournee,
  type RelancePlan,
} from "@/lib/reminders/planning";
import type { InvoiceStatus } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import { paliersActifsDepuis } from "@/lib/reminders/personnalisation";
import { reconcilerRelancesBloquees } from "@/lib/reminders/reconciliation";

/**
 * Exécution de la tâche du matin, entreprise par entreprise.
 * Utilise la connexion administrateur : CHAQUE requête est donc restreinte
 * à une entreprise (company_id). Aucun email n'est envoyé ici.
 */

const TAILLE_PAGE = 1000;

/**
 * Durée au-delà de laquelle un run resté "en_cours" est considéré comme
 * bloqué (crash ou timeout du processus) et peut être repris.
 */
const RUN_BLOQUE_APRES_MS = 30 * 60 * 1000;
const PALIERS_CONNUS = new Set([
  "j_moins_3",
  "j_plus_3",
  "j_plus_15",
  "j_plus_30",
  "j_plus_45",
]);

type Reponse = { data: unknown[] | null; error: { code?: string } | null };
type LigneFacture = {
  id: string;
  direction: Direction;
  status: InvoiceStatus;
  due_date: string;
};
type LigneRelance = { invoice_id: string; step: string; status: string };

export type ResumeTache = {
  date: string;
  entreprises: number;
  traitees: number;
  dejaTraitees: number;
  echecs: number;
  relancesPreparees: number;
  relancesAnnulees: number;
  reprisesManuelles: number;
  rappelsFournisseurs: number;
};

type Compteurs = {
  preparees: number;
  annulees: number;
  manuelles: number;
  fournisseurs: number;
};

/** Lit toutes les lignes d'une requête, page par page (la limite est de 1000). */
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

/**
 * Réserve le traitement du jour pour une entreprise.
 * Renvoie false si elle a déjà été traitée (ou si un traitement est en cours).
 * Un traitement qui avait échoué peut être repris.
 */
async function reserverExecution(
  admin: SupabaseClient,
  companyId: string,
  today: string,
  maintenant: string
): Promise<boolean> {
  const valeursReprise = {
    status: "en_cours",
    error_message: null,
    started_at: maintenant,
    finished_at: null,
  };

  const { error } = await admin
    .from("daily_runs")
    .insert({
      company_id: companyId,
      run_date: today,
      status: "en_cours",
      started_at: maintenant,
    });
  if (!error) return true;

  if (error.code !== "23505") {
    throw new Error(`Réservation impossible (${error.code ?? "inconnu"})`);
  }

  const repriseEchec = await admin
    .from("daily_runs")
    .update(valeursReprise)
    .eq("company_id", companyId)
    .eq("run_date", today)
    .eq("status", "echec")
    .select("id");
  if (repriseEchec.error) {
    throw new Error(
      `Reprise impossible (${repriseEchec.error.code ?? "inconnu"})`
    );
  }
  if ((repriseEchec.data?.length ?? 0) > 0) return true;

  const seuil = new Date(
    Date.parse(maintenant) - RUN_BLOQUE_APRES_MS
  ).toISOString();
  const repriseBloquee = await admin
    .from("daily_runs")
    .update(valeursReprise)
    .eq("company_id", companyId)
    .eq("run_date", today)
    .eq("status", "en_cours")
    .lte("started_at", seuil)
    .select("id");
  if (repriseBloquee.error) {
    throw new Error(
      `Reprise du run bloqué impossible (${repriseBloquee.error.code ?? "inconnu"})`
    );
  }
  return (repriseBloquee.data?.length ?? 0) > 0;
}

async function calculerPlan(
  admin: SupabaseClient,
  companyId: string,
  today: string
): Promise<PlanJournee> {
  const lignesFactures = (await lireTout((debut, fin) =>
    admin
      .from("invoices")
      .select("id, direction, status, due_date")
      .eq("company_id", companyId)
      .eq("status", "a_payer")
      .order("id")
      .range(debut, fin)
  )) as LigneFacture[];

  const lignesRelances = (await lireTout((debut, fin) =>
    admin
      .from("reminders")
      .select("invoice_id, step, status")
      .eq("company_id", companyId)
      .order("id")
      .range(debut, fin)
  )) as LigneRelance[];

  const factures: FacturePlan[] = lignesFactures.map((l) => ({
    id: l.id,
    direction: l.direction,
    status: l.status,
    dueDate: l.due_date,
  }));

  const relances: RelancePlan[] = [];
  for (const r of lignesRelances) {
    if (!PALIERS_CONNUS.has(r.step)) continue;
    relances.push({
      invoiceId: r.invoice_id,
      step: r.step as RelancePlan["step"],
      status: r.status,
    });
  }

  // Une relance en attente sur une facture qui n'est plus "à payer" :
  // la facture a été payée, la relance doit être annulée.
  const connues = new Set(factures.map((f) => f.id));
  for (const r of relances) {
    if (r.status === "a_valider" && !connues.has(r.invoiceId)) {
      connues.add(r.invoiceId);
      factures.push({
        id: r.invoiceId,
        direction: "a_encaisser",
        status: "payee",
        dueDate: today,
      });
    }
  }

  // Paliers désactivés par l'entreprise : ils ne sont ni préparés ni remplacés.
  const { data: desactives, error: erreurPaliers } = await admin
    .from("email_templates")
    .select("step")
    .eq("company_id", companyId)
    .eq("enabled", false);
  if (erreurPaliers) {
    throw new Error(
      `Lecture des paliers impossible (${erreurPaliers.code ?? "inconnu"})`
    );
  }
  const actifs = paliersActifsDepuis(
    (desactives ?? []).map((d) => (d as { step: string }).step)
  );

  return planifierJournee(factures, relances, today, actifs);
}

async function appliquerPlan(
  admin: SupabaseClient,
  companyId: string,
  plan: PlanJournee,
  today: string
): Promise<Compteurs> {
  const compteurs: Compteurs = {
    preparees: 0,
    annulees: 0,
    manuelles: 0,
    fournisseurs: plan.rappelsFournisseurs.length,
  };

  for (const a of plan.aAnnuler) {
    const { data, error } = await admin
      .from("reminders")
      .update({
        status: "annulee",
        error_message:
          "Annulée automatiquement : palier dépassé ou facture payée.",
      })
      .eq("company_id", companyId)
      .eq("invoice_id", a.invoiceId)
      .eq("step", a.step)
      .eq("status", "a_valider")
      .select("id");
    if (error) {
      throw new Error(`Annulation impossible (${error.code ?? "inconnu"})`);
    }
    compteurs.annulees += data?.length ?? 0;
  }

  // "ignoreDuplicates" : une relance qui existe déjà n'est jamais recréée.
  if (plan.aPreparer.length > 0) {
    const { data, error } = await admin
      .from("reminders")
      .upsert(
        plan.aPreparer.map((p) => ({
          company_id: companyId,
          invoice_id: p.invoiceId,
          step: p.step,
          status: "a_valider",
          scheduled_for: today,
        })),
        { onConflict: "invoice_id,step", ignoreDuplicates: true }
      )
      .select("id");
    if (error) {
      throw new Error(`Préparation impossible (${error.code ?? "inconnu"})`);
    }
    compteurs.preparees = data?.length ?? 0;
  }

  if (plan.reprisesManuelles.length > 0) {
    const { data, error } = await admin
      .from("reminders")
      .upsert(
        plan.reprisesManuelles.map((p) => ({
          company_id: companyId,
          invoice_id: p.invoiceId,
          step: "j_plus_45",
          status: "a_valider",
          scheduled_for: today,
        })),
        { onConflict: "invoice_id,step", ignoreDuplicates: true }
      )
      .select("id");
    if (error) {
      throw new Error(`Reprise manuelle impossible (${error.code ?? "inconnu"})`);
    }
    compteurs.manuelles = data?.length ?? 0;
  }

  return compteurs;
}

export async function executerTacheQuotidienne(
  admin: SupabaseClient,
  today: string,
  maintenant: string = new Date().toISOString()
): Promise<ResumeTache> {
  const entreprises = (await lireTout((debut, fin) =>
    admin.from("companies").select("id").order("id").range(debut, fin)
  )) as { id: string }[];

  const resume: ResumeTache = {
    date: today,
    entreprises: entreprises.length,
    traitees: 0,
    dejaTraitees: 0,
    echecs: 0,
    relancesPreparees: 0,
    relancesAnnulees: 0,
    reprisesManuelles: 0,
    rappelsFournisseurs: 0,
  };

  for (const { id } of entreprises) {
    try {
      const reservee = await reserverExecution(admin, id, today, maintenant);
      if (!reservee) {
        resume.dejaTraitees += 1;
        continue;
      }

      const reconciliation = await reconcilerRelancesBloquees(
        admin,
        id,
        maintenant
      );
      const plan = await calculerPlan(admin, id, today);
      const c = await appliquerPlan(admin, id, plan, today);

      const { error } = await admin
        .from("daily_runs")
        .update({
          status: "termine",
          prepared_count: c.preparees,
          cancelled_count: c.annulees,
          manual_count: c.manuelles,
          supplier_count: c.fournisseurs,
          recap_status:
            c.preparees +
              c.manuelles +
              c.fournisseurs +
              reconciliation.aVerifier.length >
            0
              ? "a_envoyer"
              : "non_necessaire",
          finished_at: maintenant,
        })
        .eq("company_id", id)
        .eq("run_date", today);
      if (error) {
        throw new Error(`Enregistrement impossible (${error.code ?? "inconnu"})`);
      }

      resume.traitees += 1;
      resume.relancesPreparees += c.preparees;
      resume.relancesAnnulees += c.annulees;
      resume.reprisesManuelles += c.manuelles;
      resume.rappelsFournisseurs += c.fournisseurs;
    } catch (erreur) {
      resume.echecs += 1;
      const message =
        erreur instanceof Error ? erreur.message.slice(0, 300) : "Erreur inconnue";
      // Un message ne contient jamais de nom, d'email ni de montant.
      console.error("Échec de la tâche quotidienne pour une entreprise :", message);
      await admin
        .from("daily_runs")
        .update({
          status: "echec",
          error_message: message,
          finished_at: maintenant,
        })
        .eq("company_id", id)
        .eq("run_date", today);
    }
  }

  return resume;
}