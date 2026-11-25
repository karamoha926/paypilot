import {
  calculerTableauDeBord,
  type FactureTableau,
} from "@/lib/dashboard/calcul";
import type { InvoiceStatus } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import {
  construireListes,
  type LigneRelanceBrute,
} from "@/lib/reminders/liste";
import { planifierJournee, type FacturePlan } from "@/lib/reminders/planning";
import type { DonneesRecap, ElementFournisseur } from "./recap";

/**
 * Assemble les données du récapitulatif à partir de ce qui est en base.
 * Fonction pure, testée : elle ne lit rien elle-même.
 * "Nouveau" = préparé aujourd'hui (scheduledFor = date du jour).
 */

export type FactureRecap = {
  id: string;
  direction: Direction;
  number: string;
  amountCents: number;
  dueDate: string; // AAAA-MM-JJ
  status: InvoiceStatus;
  contactName: string | null;
};

export type RelanceEnAttente = {
  id: string;
  invoiceId: string;
  step: string;
  scheduledFor: string; // AAAA-MM-JJ
  status?: string;
};

export function assemblerDonneesRecap(entree: {
  entreprise: string;
  lien: string;
  today: string;
  factures: FactureRecap[];
  relancesEnAttente: RelanceEnAttente[];
}): DonneesRecap {
  const { entreprise, lien, today, factures, relancesEnAttente } = entree;
  const parId = new Map(factures.map((f) => [f.id, f]));

  const facturesTableau: FactureTableau[] = factures.map((f) => ({
    id: f.id,
    direction: f.direction,
    status: f.status,
    amountCents: f.amountCents,
    dueDate: f.dueDate,
  }));
  const aEncaisser = calculerTableauDeBord(facturesTableau, today).aEncaisser;

  const enLigneBrute = (r: RelanceEnAttente): LigneRelanceBrute => {
    const f = parId.get(r.invoiceId);
    return {
      id: r.id,
      step: r.step,
      facture: f
        ? {
            id: f.id,
            number: f.number,
            amountCents: f.amountCents,
            dueDate: f.dueDate,
            status: f.status,
            direction: f.direction,
            contactName: f.contactName,
          }
        : null,
    };
  };

  const aVerifierBrutes = relancesEnAttente.filter(
    (r) => r.status === "a_verifier"
  );
  const enAttente = relancesEnAttente.filter((r) => r.status !== "a_verifier");

  const { aRelancer, reprises } = construireListes(
    enAttente.map(enLigneBrute),
    today
  );
  const { aRelancer: relancesAVerifier } = construireListes(
    aVerifierBrutes.map(enLigneBrute),
    today
  );
  const aVerifier = relancesAVerifier.map((r) => ({
    reminderId: r.reminderId,
    nom: r.nom,
    numero: r.numero,
    montantCents: r.montantCents,
    libelle: r.libelle,
  }));

  const preparees = new Set(
    enAttente.filter((r) => r.scheduledFor === today).map((r) => r.id)
  );
  const nouvellesRelances = aRelancer.filter((r) => preparees.has(r.reminderId));
  const nouvellesReprises = reprises.filter((r) => preparees.has(r.reminderId));

  // Rappels fournisseurs : même règle que la tâche du matin (J-3 et jour même).
  const facturesPlan: FacturePlan[] = factures.map((f) => ({
    id: f.id,
    direction: f.direction,
    status: f.status,
    dueDate: f.dueDate,
  }));
  const fournisseurs: ElementFournisseur[] = [];
  for (const rappel of planifierJournee(facturesPlan, [], today)
    .rappelsFournisseurs) {
    const f = parId.get(rappel.invoiceId);
    if (!f) continue;
    fournisseurs.push({
      nom: f.contactName ?? "Fournisseur inconnu",
      numero: f.number,
      montantCents: f.amountCents,
      dueDate: f.dueDate,
      quand: rappel.quand,
    });
  }

  return {
    entreprise,
    date: today,
    lien,
    retardCount: aEncaisser.retardCount,
    retardTotalCents: aEncaisser.retardTotalCents,
    nouvellesRelances,
    autresEnAttente: aRelancer.length - nouvellesRelances.length,
    reprises: nouvellesReprises,
    fournisseurs,
    aVerifier,
  };
}