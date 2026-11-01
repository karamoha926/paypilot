import { isValidIsoDate } from "./validation";

/**
 * Règles de dates et de retard : UN SEUL endroit pour tout le projet.
 * Les dates sont des textes AAAA-MM-JJ, sans heure, pour éviter
 * toute ambiguïté de fuseau horaire.
 */

export type InvoiceStatus = "a_payer" | "payee";

export type InvoiceTiming =
  | { state: "payee" }
  | { state: "a_venir"; daysUntilDue: number }
  | { state: "en_retard"; daysLate: number };

const formatParis = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** La date du jour à Paris, au format AAAA-MM-JJ. */
export function todayInParis(maintenant: Date = new Date()): string {
  const parties = formatParis.formatToParts(maintenant);
  const lire = (type: string) =>
    parties.find((p) => p.type === type)?.value ?? "";
  return `${lire("year")}-${lire("month")}-${lire("day")}`;
}

function enMillisecondesUtc(iso: string): number {
  const [annee, mois, jour] = iso.split("-").map(Number);
  return Date.UTC(annee, mois - 1, jour);
}

/**
 * Nombre de jours entiers entre deux dates (négatif si "to" est avant "from").
 * Le calcul se fait en UTC : le passage à l'heure d'été ou d'hiver
 * ne peut pas fausser le résultat.
 */
export function daysBetween(from: string, to: string): number {
  if (!isValidIsoDate(from) || !isValidIsoDate(to)) {
    throw new Error("Date invalide : attendu AAAA-MM-JJ.");
  }
  return Math.round(
    (enMillisecondesUtc(to) - enMillisecondesUtc(from)) / 86_400_000
  );
}

/**
 * Situation d'une facture à une date donnée.
 * "today" est une date AAAA-MM-JJ (utiliser todayInParis()).
 */
export function getInvoiceTiming(
  facture: { status: InvoiceStatus; dueDate: string },
  today: string
): InvoiceTiming {
  if (facture.status === "payee") {
    return { state: "payee" };
  }

  const ecart = daysBetween(facture.dueDate, today);
  if (ecart > 0) {
    return { state: "en_retard", daysLate: ecart };
  }
  // Math.abs évite le "-0" quand l'échéance est aujourd'hui.
  return { state: "a_venir", daysUntilDue: Math.abs(ecart) };
}

/** "1 jour de retard", "3 jours de retard". */
export function libelleRetard(jours: number): string {
  return `${jours} jour${jours > 1 ? "s" : ""} de retard`;
}