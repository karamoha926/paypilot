/**
 * Règles de la barre de navigation du bas : quel onglet est actif, et quand elle s'affiche.
 * Fonctions pures, testées. L'affichage de la barre est une aide : la sécurité des pages
 * reste assurée côté serveur.
 */

export type OngletNavigation = "accueil" | "factures" | "ajouter" | "reglages";

export function ongletActif(chemin: string): OngletNavigation | null {
  if (chemin === "/") return "accueil";
  if (chemin === "/factures/nouvelle" || chemin.startsWith("/factures/nouvelle/")) {
    return "ajouter";
  }
  if (chemin === "/factures" || chemin.startsWith("/factures/")) return "factures";
  if (chemin === "/parametres" || chemin.startsWith("/parametres/")) return "reglages";
  return null;
}

const PAGES_SANS_NAVIGATION = ["/connexion", "/inscription"];

export function navigationVisible(chemin: string, connecte: boolean): boolean {
  if (PAGES_SANS_NAVIGATION.includes(chemin) || chemin.startsWith("/auth")) {
    return false;
  }
  // Sur l'accueil, la barre n'a de sens que pour une personne connectée.
  if (chemin === "/") return connecte;
  return ongletActif(chemin) !== null;
}