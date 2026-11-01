import { parseEurosToCents } from "@/lib/money";

export const DIRECTIONS = ["a_encaisser", "a_payer"] as const;
export type Direction = (typeof DIRECTIONS)[number];

export type InvoiceInput = {
  direction: Direction;
  contactName: string;
  contactEmail: string | null;
  number: string;
  amountCents: number;
  dueDate: string; // AAAA-MM-JJ
  issueDate: string | null; // AAAA-MM-JJ
};

export type InvoiceField =
  | "direction"
  | "contactName"
  | "contactEmail"
  | "number"
  | "amount"
  | "dueDate"
  | "issueDate";

export type InvoiceErrors = Partial<Record<InvoiceField, string>>;

export type InvoiceValidation =
  | { ok: true; value: InvoiceInput }
  | { ok: false; errors: InvoiceErrors };

/** Vérifie qu'une chaîne AAAA-MM-JJ est une vraie date du calendrier. */
export function isValidIsoDate(valeur: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valeur);
  if (!m) return false;

  const annee = Number(m[1]);
  const mois = Number(m[2]);
  const jour = Number(m[3]);
  if (annee < 2000 || annee > 2100) return false;

  const d = new Date(Date.UTC(annee, mois - 1, jour));
  return (
    d.getUTCFullYear() === annee &&
    d.getUTCMonth() === mois - 1 &&
    d.getUTCDate() === jour
  );
}

function texte(valeur: unknown): string {
  return typeof valeur === "string" ? valeur.trim() : "";
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Valide les données brutes d'un formulaire de facture.
 * Renvoie soit les valeurs propres et converties, soit TOUTES les erreurs.
 */
export function validateInvoiceInput(
  brut: Record<string, unknown>
): InvoiceValidation {
  const errors: InvoiceErrors = {};

  const direction = texte(brut.direction);
  const contactName = texte(brut.contactName);
  const contactEmail = texte(brut.contactEmail);
  const number = texte(brut.number);
  const dueDate = texte(brut.dueDate);
  const issueDate = texte(brut.issueDate);

  if (!DIRECTIONS.includes(direction as Direction)) {
    errors.direction = "Choisissez : à encaisser ou à payer à un fournisseur.";
  }

  if (contactName.length === 0) {
    errors.contactName = "Indiquez le nom du client ou du fournisseur.";
  } else if (contactName.length > 200) {
    errors.contactName = "Ce nom est trop long (200 caractères maximum).";
  }

  if (
    contactEmail.length > 0 &&
    (contactEmail.length > 320 || !EMAIL.test(contactEmail))
  ) {
    errors.contactEmail = "Cette adresse email ne semble pas valide.";
  }

  if (number.length === 0) {
    errors.number = "Indiquez le numéro de la facture.";
  } else if (number.length > 100) {
    errors.number = "Ce numéro est trop long (100 caractères maximum).";
  }

  const amountCents = parseEurosToCents(texte(brut.amount));
  if (amountCents === null) {
    errors.amount =
      "Indiquez un montant valide, supérieur à 0 (exemple : 1250,50).";
  }

  if (!isValidIsoDate(dueDate)) {
    errors.dueDate = "Indiquez une date d'échéance valide.";
  }

  if (issueDate.length > 0) {
    if (!isValidIsoDate(issueDate)) {
      errors.issueDate = "Cette date d'émission n'est pas valide.";
    } else if (isValidIsoDate(dueDate) && issueDate > dueDate) {
      errors.issueDate =
        "La date d'émission doit être avant ou égale à la date d'échéance.";
    }
  }

  if (Object.keys(errors).length > 0 || amountCents === null) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      direction: direction as Direction,
      contactName,
      contactEmail: contactEmail.length > 0 ? contactEmail : null,
      number,
      amountCents,
      dueDate,
      issueDate: issueDate.length > 0 ? issueDate : null,
    },
  };
}