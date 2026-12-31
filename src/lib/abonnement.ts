import { ajouterJours, ajouterMois } from "@/lib/dashboard/encaissements";
import { todayInParis } from "@/lib/invoices/dates";

/**
 * L'offre Paypilot : une seule formule. Ces trois valeurs sont la référence pour toute l'application.
 * Pendant la phase de test, la limite n'est PAS appliquée : on affiche seulement la consommation.
 */
export const PRIX_MENSUEL_CENTS = 2499;
export const ESSAI_JOURS = 14;
export const LIMITE_FACTURES = 150;
/** À partir de ce nombre de factures ajoutées dans le mois, on prévient que la limite approche. */
export const SEUIL_ALERTE = 120;

export type NiveauConsommation = "ok" | "proche" | "atteinte";

export type Consommation = {
  ajoutees: number;
  limite: number;
  reste: number;
  pourcentage: number;
  niveau: NiveauConsommation;
  /** Début et fin de la période (AAAA-MM-JJ) : pour l'instant, le mois calendaire à Paris. */
  debut: string;
  fin: string;
};

/** Compte les factures AJOUTÉES (saisies ou importées, clients et fournisseurs) pendant le mois en cours. */
export function calculerConsommation(
  factures: { createdAt: string }[],
  aujourdhui: string
): Consommation {
  const mois = aujourdhui.slice(0, 7);

  let ajoutees = 0;
  for (const f of factures) {
    const instant = new Date(f.createdAt);
    if (Number.isNaN(instant.getTime())) continue;
    if (todayInParis(instant).startsWith(mois)) ajoutees += 1;
  }

  const niveau: NiveauConsommation =
    ajoutees >= LIMITE_FACTURES ? "atteinte" : ajoutees >= SEUIL_ALERTE ? "proche" : "ok";

  return {
    ajoutees,
    limite: LIMITE_FACTURES,
    reste: Math.max(0, LIMITE_FACTURES - ajoutees),
    pourcentage: Math.min(100, Math.round((100 * ajoutees) / LIMITE_FACTURES)),
    niveau,
    debut: `${mois}-01`,
    fin: ajouterJours(`${ajouterMois(mois, 1)}-01`, -1),
  };
}