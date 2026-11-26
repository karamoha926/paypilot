/**
 * Informations légales de l'éditeur : À COMPLÉTER avant d'ouvrir le service à de vraies entreprises.
 * Les pages "Mentions légales", "Confidentialité" et "Conditions" lisent ce fichier.
 * Tant qu'un champ est vide, la page affiche "[À compléter]" et un bandeau "version provisoire".
 * Les textes de ces pages sont des modèles : à faire relire par un professionnel avant la commercialisation.
 */

export type Editeur = {
  denomination: string; // nom de l'entreprise, ou nom et prénom de l'entrepreneur individuel
  forme: string; // par exemple : micro-entreprise, SAS, SARL
  adresse: string;
  siret: string;
  email: string;
  telephone: string;
  directeurPublication: string;
  tva: string; // facultatif
};

export type Prestataire = {
  cle: string;
  nom: string;
  role: string;
  hebergeur: boolean;
  adresse: string; // à copier depuis les mentions légales officielles du prestataire
  telephone: string; // idem
  localisation: string; // où les données sont traitées
};

export type Conservation = {
  apresCloture: string; // par exemple : "30 jours" (décision à valider avec un juriste)
};

export const EDITEUR: Editeur = {
  denomination: "",
  forme: "",
  adresse: "",
  siret: "",
  email: "",
  telephone: "",
  directeurPublication: "",
  tva: "",
};

export const CONSERVATION: Conservation = {
  apresCloture: "",
};

export const PRESTATAIRES: Prestataire[] = [
  {
    cle: "vercel",
    nom: "Vercel Inc.",
    role: "Hébergement de l’application",
    hebergeur: true,
    adresse: "",
    telephone: "",
    localisation: "Fonctions de l’application exécutées à Paris (région cdg1)",
  },
  {
    cle: "supabase",
    nom: "Supabase",
    role: "Base de données et authentification",
    hebergeur: true,
    adresse: "",
    telephone: "",
    localisation: "",
  },
  {
    cle: "resend",
    nom: "Resend",
    role: "Envoi des emails",
    hebergeur: false,
    adresse: "",
    telephone: "",
    localisation: "",
  },
];

export const DATE_MISE_A_JOUR = "26/11/2026";

/** La liste de ce qui reste à compléter avant l'ouverture à de vraies entreprises. */
export function champsManquants(
  editeur: Editeur,
  conservation: Conservation,
  prestataires: Prestataire[]
): string[] {
  const manquants: string[] = [];
  const vide = (valeur: string) => valeur.trim() === "";

  const requis: [keyof Editeur, string][] = [
    ["denomination", "nom ou dénomination"],
    ["forme", "forme juridique"],
    ["adresse", "adresse"],
    ["siret", "SIRET"],
    ["email", "adresse email"],
    ["telephone", "téléphone"],
    ["directeurPublication", "directeur de la publication"],
  ];
  for (const [cle, libelle] of requis) {
    if (vide(editeur[cle])) manquants.push(`Éditeur : ${libelle}`);
  }

  if (vide(conservation.apresCloture)) {
    manquants.push("Conservation : délai de suppression après la clôture du compte");
  }

  for (const p of prestataires) {
    if (p.hebergeur) {
      if (vide(p.adresse)) manquants.push(`Hébergeur ${p.nom} : adresse`);
      if (vide(p.telephone)) manquants.push(`Hébergeur ${p.nom} : téléphone`);
    }
    if (vide(p.localisation)) {
      manquants.push(`Prestataire ${p.nom} : lieu de traitement des données`);
    }
  }

  return manquants;
}