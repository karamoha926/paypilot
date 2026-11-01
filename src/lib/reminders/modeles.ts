import { formatCents } from "@/lib/money";
import { formatDateFr } from "@/lib/invoices/affichage";

/**
 * Modèles d'emails de relance : texte fixe + variables, sans aucune IA.
 * Rien n'est inventé : tous les chiffres viennent des données réelles.
 */

export const PALIERS_CLIENT = [
  "j_moins_3",
  "j_plus_3",
  "j_plus_15",
  "j_plus_30",
] as const;
export type PalierClient = (typeof PALIERS_CLIENT)[number];

export const VARIABLES = [
  "client",
  "montant",
  "numero",
  "echeance",
  "entreprise",
] as const;
export type Variable = (typeof VARIABLES)[number];
export type Valeurs = Record<Variable, string>;

export type Modele = { subject: string; body: string };

export const MODELES_PAR_DEFAUT: Record<PalierClient, Modele> = {
  j_moins_3: {
    subject: "Rappel : facture {numero} à échéance le {echeance}",
    body: `Bonjour {client},

Petit rappel amical : la facture {numero} d'un montant de {montant} arrive à échéance le {echeance}.

Si le règlement est déjà programmé, vous pouvez ignorer ce message.

Cordialement,
{entreprise}`,
  },
  j_plus_3: {
    subject: "Facture {numero} : un oubli peut-être ?",
    body: `Bonjour {client},

Sauf erreur de notre part, la facture {numero} d'un montant de {montant}, échue le {echeance}, n'a pas encore été réglée.

Il s'agit sans doute d'un oubli. Si le paiement a déjà été effectué, merci de ne pas tenir compte de ce message.

Cordialement,
{entreprise}`,
  },
  j_plus_15: {
    subject: "Facture {numero} impayée : merci de nous indiquer une date de paiement",
    body: `Bonjour {client},

Malgré notre précédent rappel, la facture {numero} d'un montant de {montant}, échue le {echeance}, reste impayée.

Pourriez-vous nous indiquer la date à laquelle le règlement sera effectué ? Si vous rencontrez une difficulté, n'hésitez pas à nous contacter pour que nous trouvions une solution ensemble.

Cordialement,
{entreprise}`,
  },
  j_plus_30: {
    subject: "Dernier rappel : facture {numero} impayée",
    body: `Bonjour {client},

Nos précédents rappels sont restés sans réponse : la facture {numero} d'un montant de {montant}, échue le {echeance}, n'est toujours pas réglée.

Nous vous demandons de bien vouloir procéder au règlement dans les plus brefs délais, ou de nous contacter si un désaccord subsiste.

Cordialement,
{entreprise}`,
  },
};

const MOTIF_VARIABLE = new RegExp("\\{(" + VARIABLES.join("|") + ")\\}", "g");

/** Retire les sauts de ligne et autres séparateurs d'une valeur injectée. */
export function nettoyerValeur(valeur: string): string {
  return valeur.replace(/[\r\n\t\v\f\u0085\u2028\u2029]+/g, " ").trim();
}

/**
 * Remplace les variables en UNE SEULE passe : une valeur qui contient
 * elle-même "{montant}" n'est jamais remplacée une seconde fois.
 * Les variables inconnues restent telles quelles.
 */
export function remplacerVariables(texte: string, valeurs: Valeurs): string {
  return texte.replace(
    MOTIF_VARIABLE,
    (_correspondance: string, nom: string) => valeurs[nom as Variable]
  );
}

const ENTITES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function echapperHtml(texte: string): string {
  return texte.replace(/[&<>"']/g, (c) => ENTITES[c]);
}

/** Transforme un texte brut en paragraphes HTML, en échappant tout. */
export function texteVersHtml(texte: string): string {
  return texte
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map(
      (paragraphe) =>
        `<p style="margin:0 0 16px 0;">${echapperHtml(paragraphe).replace(/\n/g, "<br>")}</p>`
    )
    .join("\n");
}

export type DonneesRelance = {
  client: string;
  montantCents: number;
  numero: string;
  dueDate: string; // AAAA-MM-JJ
  entreprise: string;
};

export type EmailRendu = { subject: string; text: string; html: string };

/** Produit l'objet, le texte et la version HTML d'un email de relance. */
export function rendreEmail(
  modele: Modele,
  donnees: DonneesRelance
): EmailRendu {
  const valeurs: Valeurs = {
    client: nettoyerValeur(donnees.client),
    montant: formatCents(donnees.montantCents),
    numero: nettoyerValeur(donnees.numero),
    echeance: formatDateFr(donnees.dueDate),
    entreprise: nettoyerValeur(donnees.entreprise),
  };

  const subject = nettoyerValeur(remplacerVariables(modele.subject, valeurs));
  const text = remplacerVariables(modele.body, valeurs);

  return { subject, text, html: texteVersHtml(text) };
}