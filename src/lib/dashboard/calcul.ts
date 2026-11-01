import {
  daysBetween,
  getInvoiceTiming,
  type InvoiceStatus,
} from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";

/**
 * Calculs du tableau de bord : UN SEUL endroit, testé.
 * Tous les montants sont des centimes entiers.
 * Les sommes à encaisser et les sommes à payer sont toujours séparées.
 */

export type FactureTableau = {
  id: string;
  direction: Direction;
  status: InvoiceStatus;
  amountCents: number;
  dueDate: string; // AAAA-MM-JJ
};

export type FactureEnRetard = {
  id: string;
  daysLate: number;
  amountCents: number;
};

export type BilanCategorie = {
  retardCount: number;
  retardTotalCents: number;
  /** Du plus en retard au moins en retard. */
  retards: FactureEnRetard[];
  avenirCount: number;
  avenirTotalCents: number;
  prochaineEcheance: string | null;
  prochaineEcheanceJours: number | null;
};

export type EtatTableauDeBord = "vide" | "a_jour" | "en_retard";

export type TableauDeBord = {
  etat: EtatTableauDeBord;
  aEncaisser: BilanCategorie;
  aPayer: BilanCategorie;
};

function bilan(factures: FactureTableau[], today: string): BilanCategorie {
  const retards: FactureEnRetard[] = [];
  let avenirCount = 0;
  let avenirTotalCents = 0;
  let prochaine: string | null = null;

  for (const f of factures) {
    const timing = getInvoiceTiming(
      { status: f.status, dueDate: f.dueDate },
      today
    );

    if (timing.state === "en_retard") {
      retards.push({
        id: f.id,
        daysLate: timing.daysLate,
        amountCents: f.amountCents,
      });
    } else if (timing.state === "a_venir") {
      avenirCount += 1;
      avenirTotalCents += f.amountCents;
      if (prochaine === null || f.dueDate < prochaine) {
        prochaine = f.dueDate;
      }
    }
    // Une facture payée n'entre dans aucun total.
  }

  retards.sort((a, b) => b.daysLate - a.daysLate || a.id.localeCompare(b.id));

  return {
    retardCount: retards.length,
    retardTotalCents: retards.reduce((somme, r) => somme + r.amountCents, 0),
    retards,
    avenirCount,
    avenirTotalCents,
    prochaineEcheance: prochaine,
    prochaineEcheanceJours:
      prochaine === null ? null : daysBetween(today, prochaine),
  };
}

/**
 * Calcule le tableau de bord à partir de TOUTES les factures du compte
 * (payées comprises) et de la date du jour à Paris.
 */
export function calculerTableauDeBord(
  factures: FactureTableau[],
  today: string
): TableauDeBord {
  const aEncaisser = bilan(
    factures.filter((f) => f.direction === "a_encaisser"),
    today
  );
  const aPayer = bilan(
    factures.filter((f) => f.direction === "a_payer"),
    today
  );

  let etat: EtatTableauDeBord;
  if (factures.length === 0) {
    etat = "vide";
  } else if (aEncaisser.retardCount > 0) {
    etat = "en_retard";
  } else {
    etat = "a_jour";
  }

  return { etat, aEncaisser, aPayer };
}