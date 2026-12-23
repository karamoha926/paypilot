import { todayInParis } from "@/lib/invoices/dates";
import type { FactureSituation } from "./situation";

/**
 * Encaissements des factures CLIENTS, d'après la date (heure de Paris) à laquelle
 * elles ont été marquées « payées ». Les factures fournisseurs ne sont jamais comptées.
 */

export type PeriodeGraphique = "7j" | "30j" | "6m" | "12m";

export const PERIODES: readonly {
  id: PeriodeGraphique;
  libelle: string;
  description: string;
}[] = [
  { id: "7j", libelle: "7 jours", description: "les 7 derniers jours" },
  { id: "30j", libelle: "30 jours", description: "les 30 derniers jours" },
  { id: "6m", libelle: "6 mois", description: "les 6 derniers mois" },
  { id: "12m", libelle: "Année", description: "les 12 derniers mois" },
];

export type PointGraphique = {
  cle: string;
  libelle: string;
  detail: string;
  cents: number;
  factures: number;
};

export type SerieEncaissements = {
  periode: PeriodeGraphique;
  points: PointGraphique[];
  totalCents: number;
  facturesCount: number;
};

const JOUR_MS = 86_400_000;

export function versUtc(date: string): number {
  const [a, m, j] = date.split("-").map(Number);
  return Date.UTC(a, m - 1, j);
}
export function ajouterJours(date: string, n: number): string {
  return new Date(versUtc(date) + n * JOUR_MS).toISOString().slice(0, 10);
}
/** Ajoute des mois à « AAAA-MM ». */
export function ajouterMois(mois: string, n: number): string {
  const [a, m] = mois.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  const annee = Math.floor(total / 12);
  const numero = (total % 12) + 1;
  return `${annee}-${String(numero).padStart(2, "0")}`;
}
export function ecartJours(de: string, a: string): number {
  return Math.round((versUtc(a) - versUtc(de)) / JOUR_MS);
}

const SEMAINE_COURT = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", weekday: "short" });
const JOUR_NUM = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", day: "numeric" });
const JOUR_LONG = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
});
const MOIS_COURT = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "short" });
const MOIS_LONG = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "long", year: "numeric" });

const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const instant = (date: string) => new Date(versUtc(date));

/** Les paiements clients : jour (heure de Paris) et montant. Le reste est ignoré. */
function paiementsClients(factures: FactureSituation[]): { jour: string; cents: number }[] {
  const resultat: { jour: string; cents: number }[] = [];
  for (const f of factures) {
    if (f.direction !== "a_encaisser" || f.status !== "payee" || !f.paidAt) continue;
    const quand = new Date(f.paidAt);
    if (Number.isNaN(quand.getTime())) continue;
    resultat.push({ jour: todayInParis(quand), cents: f.amountCents });
  }
  return resultat;
}

export function calculerSerie(
  factures: FactureSituation[],
  periode: PeriodeGraphique,
  aujourdhui: string
): SerieEncaissements {
  const parJours = periode === "7j" || periode === "30j";
  const n = periode === "7j" ? 7 : periode === "30j" ? 30 : periode === "6m" ? 6 : 12;
  const cles = Array.from({ length: n }, (_, i) =>
    parJours
      ? ajouterJours(aujourdhui, i - (n - 1))
      : ajouterMois(aujourdhui.slice(0, 7), i - (n - 1))
  );

  const cases = new Map(cles.map((c) => [c, { cents: 0, factures: 0 }]));
  for (const p of paiementsClients(factures)) {
    const cas = cases.get(parJours ? p.jour : p.jour.slice(0, 7));
    if (cas) {
      cas.cents += p.cents;
      cas.factures += 1;
    }
  }

  const points: PointGraphique[] = cles.map((cle) => {
    const cas = cases.get(cle) ?? { cents: 0, factures: 0 };
    const libelle = parJours
      ? periode === "7j"
        ? `${SEMAINE_COURT.format(instant(cle))} ${JOUR_NUM.format(instant(cle))}`
        : JOUR_NUM.format(instant(cle))
      : MOIS_COURT.format(instant(`${cle}-01`));
    const detail = parJours
      ? majuscule(JOUR_LONG.format(instant(cle)))
      : majuscule(MOIS_LONG.format(instant(`${cle}-01`)));
    return { cle, libelle, detail, cents: cas.cents, factures: cas.factures };
  });

  return {
    periode,
    points,
    totalCents: points.reduce((s, p) => s + p.cents, 0),
    facturesCount: points.reduce((s, p) => s + p.factures, 0),
  };
}

export function calculerToutesLesSeries(
  factures: FactureSituation[],
  aujourdhui: string
): Record<PeriodeGraphique, SerieEncaissements> {
  return {
    "7j": calculerSerie(factures, "7j", aujourdhui),
    "30j": calculerSerie(factures, "30j", aujourdhui),
    "6m": calculerSerie(factures, "6m", aujourdhui),
    "12m": calculerSerie(factures, "12m", aujourdhui),
  };
}

/** Une échelle « ronde » (1, 2, 2,5 ou 5 × 10^n euros) avec 3 graduations. Minimum : 1 €. */
export function echelleGraphique(maxCents: number): { maxCents: number; graduations: number[] } {
  if (!(maxCents > 0)) {
    return { maxCents: 10000, graduations: [0, 5000, 10000] };
  }
  const euros = maxCents / 100;
  const grandeur = Math.pow(10, Math.floor(Math.log10(euros)));
  const normalise = euros / grandeur;
  const joli = normalise <= 1 ? 1 : normalise <= 2 ? 2 : normalise <= 2.5 ? 2.5 : normalise <= 5 ? 5 : 10;
  const max = Math.max(Math.round(joli * grandeur * 100), 100);
  return { maxCents: max, graduations: [0, Math.round(max / 2), max] };
}

export type StatistiquesPaiement = {
  facturesPayees: number;
  encaisseCents: number;
  dansLesDelais: number;
  enRetard: number;
  tauxDansLesDelais: number | null;
  retardMoyenJours: number | null;
};

/** Sur les 12 derniers mois : combien de factures clients sont payées à l'échéance, et avec quel retard sinon. */
export function calculerStatistiques(
  factures: FactureSituation[],
  aujourdhui: string
): StatistiquesPaiement {
  const debut = `${ajouterMois(aujourdhui.slice(0, 7), -11)}-01`;
  let facturesPayees = 0;
  let encaisseCents = 0;
  let enRetard = 0;
  let sommeRetard = 0;

  for (const f of factures) {
    if (f.direction !== "a_encaisser" || f.status !== "payee" || !f.paidAt) continue;
    const quand = new Date(f.paidAt);
    if (Number.isNaN(quand.getTime())) continue;
    const jour = todayInParis(quand);
    if (jour < debut || jour > aujourdhui) continue;

    facturesPayees += 1;
    encaisseCents += f.amountCents;
    const retard = ecartJours(f.dueDate, jour);
    if (retard > 0) {
      enRetard += 1;
      sommeRetard += retard;
    }
  }

  const dansLesDelais = facturesPayees - enRetard;
  return {
    facturesPayees,
    encaisseCents,
    dansLesDelais,
    enRetard,
    tauxDansLesDelais:
      facturesPayees > 0 ? Math.round((100 * dansLesDelais) / facturesPayees) : null,
    retardMoyenJours: enRetard > 0 ? Math.round(sommeRetard / enRetard) : null,
  };
}