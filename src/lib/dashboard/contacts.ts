import { getInvoiceTiming } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import type { FactureSituation } from "./situation";

export type FicheContact = {
  contactId: string;
  nom: string;
  email: string | null;
  facturesCount: number;
  impayeesCount: number;
  impayeesCents: number;
  retardCount: number;
  retardCents: number;
  joursRetardMax: number;
  payeesCount: number;
  payeesCents: number;
};

/** Les clients (à_encaisser) ou les fournisseurs (à_payer) qui ont au moins une facture. */
export function construireContacts(
  factures: FactureSituation[],
  direction: Direction,
  aujourdhui: string
): FicheContact[] {
  const fiches = new Map<string, FicheContact>();

  for (const f of factures) {
    if (f.direction !== direction) continue;
    let fiche = fiches.get(f.contactId);
    if (!fiche) {
      fiche = {
        contactId: f.contactId,
        nom: f.contactNom,
        email: null,
        facturesCount: 0,
        impayeesCount: 0,
        impayeesCents: 0,
        retardCount: 0,
        retardCents: 0,
        joursRetardMax: 0,
        payeesCount: 0,
        payeesCents: 0,
      };
      fiches.set(f.contactId, fiche);
    }
    if (fiche.email === null && (f.contactEmail ?? "").trim() !== "") {
      fiche.email = (f.contactEmail ?? "").trim();
    }

    fiche.facturesCount += 1;
    const timing = getInvoiceTiming({ status: f.status, dueDate: f.dueDate }, aujourdhui);
    if (timing.state === "payee") {
      fiche.payeesCount += 1;
      fiche.payeesCents += f.amountCents;
      continue;
    }
    fiche.impayeesCount += 1;
    fiche.impayeesCents += f.amountCents;
    if (timing.state === "en_retard") {
      fiche.retardCount += 1;
      fiche.retardCents += f.amountCents;
      fiche.joursRetardMax = Math.max(fiche.joursRetardMax, timing.daysLate);
    }
  }

  return [...fiches.values()].sort(
    (a, b) =>
      b.retardCents - a.retardCents ||
      b.impayeesCents - a.impayeesCents ||
      a.nom.localeCompare(b.nom, "fr")
  );
}

export function totauxContacts(fiches: FicheContact[]) {
  return {
    nombre: fiches.length,
    impayeesCents: fiches.reduce((s, f) => s + f.impayeesCents, 0),
    retardCents: fiches.reduce((s, f) => s + f.retardCents, 0),
  };
}