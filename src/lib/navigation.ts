/**
 * Règles de navigation : barre latérale (tablette et ordinateur) et barre du bas (téléphone).
 * Fonctions pures, testées. Un test vérifie aussi que chaque rubrique « disponible » mène
 * à une vraie page, et qu'aucune page existante n'est encore marquée « bientôt ».
 */

export type CleNavigation =
  | "tableau"
  | "factures"
  | "clients"
  | "relances"
  | "fournisseurs"
  | "statistiques"
  | "notifications"
  | "abonnement"
  | "parametres"
  | "aide";

export type ElementNavigation = {
  cle: CleNavigation;
  libelle: string;
  href: string;
  /** true seulement si la page existe vraiment. */
  disponible: boolean;
  groupe: "principal" | "compte";
};

/** true : les rubriques pas encore construites sont cachées au lieu d'afficher « Bientôt ». */
export const MASQUER_BIENTOT = false;

export const ELEMENTS_NAVIGATION: readonly ElementNavigation[] = [
  { cle: "tableau", libelle: "Tableau de bord", href: "/", disponible: true, groupe: "principal" },
  { cle: "factures", libelle: "Factures", href: "/factures", disponible: true, groupe: "principal" },
  { cle: "clients", libelle: "Clients", href: "/clients", disponible: false, groupe: "principal" },
  { cle: "relances", libelle: "Relances", href: "/relances", disponible: false, groupe: "principal" },
  { cle: "fournisseurs", libelle: "Fournisseurs", href: "/fournisseurs", disponible: false, groupe: "principal" },
  { cle: "statistiques", libelle: "Statistiques", href: "/statistiques", disponible: false, groupe: "principal" },
  { cle: "notifications", libelle: "Notifications", href: "/notifications", disponible: false, groupe: "compte" },
  { cle: "abonnement", libelle: "Abonnement", href: "/abonnement", disponible: false, groupe: "compte" },
  { cle: "parametres", libelle: "Paramètres", href: "/parametres", disponible: true, groupe: "compte" },
  { cle: "aide", libelle: "Aide et assistance", href: "/aide", disponible: true, groupe: "compte" },
];

export function elementsVisibles(
  masquerBientot: boolean = MASQUER_BIENTOT
): ElementNavigation[] {
  return ELEMENTS_NAVIGATION.filter((e) => e.disponible || !masquerBientot);
}

/** La rubrique de la barre latérale qui correspond à une adresse, ou null hors de l'application. */
export function cleActive(chemin: string): CleNavigation | null {
  const dans = (base: string) => chemin === base || chemin.startsWith(`${base}/`);
  if (chemin === "/") return "tableau";
  if (dans("/factures")) return "factures";
  if (dans("/clients")) return "clients";
  if (dans("/relances")) return "relances";
  if (dans("/fournisseurs")) return "fournisseurs";
  if (dans("/statistiques")) return "statistiques";
  if (dans("/notifications")) return "notifications";
  if (dans("/abonnement")) return "abonnement";
  if (dans("/parametres")) return "parametres";
  if (dans("/aide")) return "aide";
  return null;
}

/** La navigation s'affiche dans l'application, jamais sur la connexion, l'inscription ou les pages légales. */
export function navigationVisible(chemin: string): boolean {
  return cleActive(chemin) !== null;
}

/* ------------------------------ Téléphone : barre du bas ------------------------------ */

export type OngletMobile = "accueil" | "factures" | "ajouter" | "reglages";

/** L'ordre ici est celui de la barre du bas, de gauche à droite. */
export const ONGLETS_MOBILE: readonly {
  id: OngletMobile;
  libelle: string;
  href: string;
}[] = [
  { id: "accueil", libelle: "Accueil", href: "/" },
  { id: "factures", libelle: "Factures", href: "/factures" },
  { id: "ajouter", libelle: "Ajouter", href: "/factures/nouvelle" },
  { id: "reglages", libelle: "Réglages", href: "/parametres" },
];

export function ongletActif(chemin: string): OngletMobile | null {
  const cle = cleActive(chemin);
  if (cle === null) return null;
  if (cle === "tableau") return "accueil";
  if (chemin === "/factures/nouvelle" || chemin.startsWith("/factures/nouvelle/")) {
    return "ajouter";
  }
  if (cle === "factures") return "factures";
  if (cle === "parametres" || cle === "aide") return "reglages";
  return null; // pages à venir : aucun onglet n'est souligné
}

export function indiceOnglet(onglet: OngletMobile): number {
  return ONGLETS_MOBILE.findIndex((o) => o.id === onglet);
}

/* ------------------------------ Profil ------------------------------ */

/** Les initiales du rond de profil : celle du prénom, sinon celles de l'entreprise (2 au maximum). */
export function initiales(prenom: string | null, entreprise: string): string {
  const premiere = (mot: string) =>
    Array.from(mot)[0]?.toLocaleUpperCase("fr-FR") ?? "";

  const nom = (prenom ?? "").trim();
  if (nom !== "") return premiere(nom);

  const mots = entreprise.trim().split(/[\s-]+/).filter(Boolean).slice(0, 2);
  const resultat = mots.map(premiere).join("");
  return resultat === "" ? "?" : resultat;
}