import { getInvoiceTiming } from "@/lib/invoices/dates";
import { libelleEcheance } from "@/lib/invoices/affichage";
import { PALIERS_CLIENT, type PalierClient } from "./modeles";

/**
 * Prépare ce que le tableau de bord affiche à partir des relances "à valider".
 * Fonction pure, testée : elle ne lit rien, elle trie et filtre.
 */

export type FactureBrute = {
  id: string;
  number: string;
  amountCents: number;
  dueDate: string; // AAAA-MM-JJ
  status: string;
  direction: string;
  contactName: string | null;
};

export type LigneRelanceBrute = {
  id: string;
  step: string;
  facture: FactureBrute | null;
};

export type ElementARelancer = {
  reminderId: string;
  invoiceId: string;
  step: PalierClient;
  nom: string;
  numero: string;
  montantCents: number;
  enRetard: boolean;
  libelle: string;
};

export type ElementReprise = {
  reminderId: string;
  invoiceId: string;
  nom: string;
  numero: string;
  montantCents: number;
  joursDeRetard: number;
};

function estPalierClient(step: string): step is PalierClient {
  return (PALIERS_CLIENT as readonly string[]).includes(step);
}

export function construireListes(
  lignes: LigneRelanceBrute[],
  today: string
): { aRelancer: ElementARelancer[]; reprises: ElementReprise[] } {
  const relances: { ordre: number; element: ElementARelancer }[] = [];
  const reprises: { ordre: number; element: ElementReprise }[] = [];

  for (const ligne of lignes) {
    const f = ligne.facture;
    // Une facture payée, une facture fournisseur ou une ligne sans facture
    // n'est jamais proposée à la relance.
    if (!f || f.direction !== "a_encaisser" || f.status !== "a_payer") continue;

    const nom = f.contactName ?? "Contact inconnu";
    const timing = getInvoiceTiming(
      { status: "a_payer", dueDate: f.dueDate },
      today
    );

    if (ligne.step === "j_plus_45") {
      if (timing.state === "en_retard") {
        reprises.push({
          ordre: timing.daysLate,
          element: {
            reminderId: ligne.id,
            invoiceId: f.id,
            nom,
            numero: f.number,
            montantCents: f.amountCents,
            joursDeRetard: timing.daysLate,
          },
        });
      }
      continue;
    }

    if (!estPalierClient(ligne.step)) continue;

    const ordre =
      timing.state === "en_retard"
        ? timing.daysLate
        : timing.state === "a_venir"
          ? -timing.daysUntilDue
          : 0;

    relances.push({
      ordre,
      element: {
        reminderId: ligne.id,
        invoiceId: f.id,
        step: ligne.step,
        nom,
        numero: f.number,
        montantCents: f.amountCents,
        enRetard: timing.state === "en_retard",
        libelle: libelleEcheance(timing),
      },
    });
  }

  // Les plus en retard en premier, puis ordre stable.
  relances.sort(
    (a, b) =>
      b.ordre - a.ordre ||
      a.element.nom.localeCompare(b.element.nom) ||
      a.element.reminderId.localeCompare(b.element.reminderId)
  );
  reprises.sort(
    (a, b) =>
      b.ordre - a.ordre ||
      a.element.nom.localeCompare(b.element.nom) ||
      a.element.reminderId.localeCompare(b.element.reminderId)
  );

  return {
    aRelancer: relances.map((r) => r.element),
    reprises: reprises.map((r) => r.element),
  };
}