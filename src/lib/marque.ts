/**
 * Le nom du produit, à UN SEUL endroit.
 * Pour changer de nom un jour : modifier ce fichier (et relancer les icônes si besoin).
 */

/** Le nom en deux parties, pour le logo en deux tons ("Pay" + "pilot"). */
export const NOM_PARTIES = ["Pay", "pilot"] as const;

export const NOM_PRODUIT = NOM_PARTIES.join("");

export const SLOGAN = "Récupérez vos impayés sans relancer vous-même";

export const DESCRIPTION =
  "Suivez vos factures et récupérez vos impayés sans relancer vous-même.";