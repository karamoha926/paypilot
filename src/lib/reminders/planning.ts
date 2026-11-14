import {
  getInvoiceTiming,
  type InvoiceStatus,
  type InvoiceTiming,
} from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import { PALIERS_CLIENT, type PalierClient } from "./modeles";

/**
 * Le "cerveau" de la tâche du matin : décide quoi faire, sans rien écrire
 * ni envoyer. Fonction pure, entièrement testée.
 * Elle prépare des relances "à valider" : aucun envoi sans confirmation.
 */

export type FacturePlan = {
  id: string;
  direction: Direction;
  status: InvoiceStatus;
  dueDate: string; // AAAA-MM-JJ
};

export type PalierPlan = PalierClient | "j_plus_45";

export type RelancePlan = {
  invoiceId: string;
  step: PalierPlan;
  status: string;
};

export type PlanJournee = {
  /** Relances client à créer avec le statut "a_valider". */
  aPreparer: { invoiceId: string; step: PalierClient }[];
  /** Relances en attente devenues sans objet : à passer en "annulee". */
  aAnnuler: { invoiceId: string; step: PalierPlan }[];
  /** Factures arrivées à 45 jours de retard : reprise manuelle (une seule fois). */
  reprisesManuelles: { invoiceId: string }[];
  /** Rappels pour l'entreprise elle-même (factures fournisseurs). */
  rappelsFournisseurs: {
    invoiceId: string;
    quand: "dans_3_jours" | "aujourd_hui";
  }[];
};

export type PalierAutomatique = PalierClient | "arret" | null;

const TOUS_LES_PALIERS: ReadonlySet<PalierClient> = new Set(PALIERS_CLIENT);

/** Palier atteint aujourd'hui par une facture à encaisser. */
export function palierAutomatique(timing: InvoiceTiming): PalierAutomatique {
  switch (timing.state) {
    case "payee":
      return null;
    case "a_venir":
      return timing.daysUntilDue <= 3 ? "j_moins_3" : null;
    case "en_retard":
      if (timing.daysLate >= 45) return "arret";
      if (timing.daysLate >= 30) return "j_plus_30";
      if (timing.daysLate >= 15) return "j_plus_15";
      if (timing.daysLate >= 3) return "j_plus_3";
      return null;
  }
}

export function planifierJournee(
  factures: FacturePlan[],
  relances: RelancePlan[],
  today: string,
  /** Paliers que l'entreprise n'a pas désactivés (tous, par défaut). */
  paliersActifs: ReadonlySet<PalierClient> = TOUS_LES_PALIERS
): PlanJournee {
  const plan: PlanJournee = {
    aPreparer: [],
    aAnnuler: [],
    reprisesManuelles: [],
    rappelsFournisseurs: [],
  };

  const parFacture = new Map<string, RelancePlan[]>();
  for (const r of relances) {
    const liste = parFacture.get(r.invoiceId) ?? [];
    liste.push(r);
    parFacture.set(r.invoiceId, liste);
  }

  // Ordre stable : le même jour, avec les mêmes données, donne le même plan.
  const triees = [...factures].sort((a, b) => a.id.localeCompare(b.id));

  for (const f of triees) {
    const timing = getInvoiceTiming(
      { status: f.status, dueDate: f.dueDate },
      today
    );

    // Factures fournisseurs : rappels à l'entreprise, jamais de relance client.
    if (f.direction === "a_payer") {
      if (timing.state === "a_venir") {
        if (timing.daysUntilDue === 3) {
          plan.rappelsFournisseurs.push({
            invoiceId: f.id,
            quand: "dans_3_jours",
          });
        } else if (timing.daysUntilDue === 0) {
          plan.rappelsFournisseurs.push({
            invoiceId: f.id,
            quand: "aujourd_hui",
          });
        }
      }
      continue;
    }

    const existantes = parFacture.get(f.id) ?? [];
    let palier: PalierAutomatique = palierAutomatique(timing);

    // Un palier désactivé par l'entreprise n'est ni préparé, ni remplacé par un autre.
    // (L'arrêt à 45 jours n'est pas un email client : il reste toujours actif.)
    if (palier !== null && palier !== "arret" && !paliersActifs.has(palier)) {
      palier = null;
    }

    const palierActuel: PalierPlan | null =
      palier === "arret" ? "j_plus_45" : palier;

    // Une relance en attente n'est valable que pour la situation actuelle.
    // (Facture payée ou palier désactivé : palierActuel est null, tout ce qui attend est annulé.)
    for (const r of existantes) {
      if (r.status === "a_valider" && r.step !== palierActuel) {
        plan.aAnnuler.push({ invoiceId: f.id, step: r.step });
      }
    }

    if (palier === null) continue;

    if (palier === "arret") {
      const dejaSignale = existantes.some((r) => r.step === "j_plus_45");
      if (!dejaSignale) {
        plan.reprisesManuelles.push({ invoiceId: f.id });
      }
      continue;
    }

    // Un palier n'est jamais préparé deux fois, quel que soit le statut existant.
    const dejaPrepare = existantes.some((r) => r.step === palier);
    if (!dejaPrepare) {
      plan.aPreparer.push({ invoiceId: f.id, step: palier });
    }
  }

  return plan;
}