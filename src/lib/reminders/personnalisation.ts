import {
  MODELES_PAR_DEFAUT,
  PALIERS_CLIENT,
  VARIABLES,
  type Modele,
  type PalierClient,
} from "./modeles";

/**
 * Personnalisation des messages de relance par l'entreprise.
 * Fonctions pures, testées : validation, choix du modèle, paliers actifs.
 */

export type LigneModele = {
  step: string;
  subject: string;
  body: string;
  enabled: boolean;
};

export type ErreursModele = { subject?: string; body?: string };

export type ResultatModele =
  | { ok: true; value: Modele }
  | { ok: false; errors: ErreursModele };

const MAX_OBJET = 300;
const MAX_CORPS = 10_000;
const ACCOLADES = /\{([^{}\n]{1,40})\}/g;

export function estPalierClient(valeur: unknown): valeur is PalierClient {
  return (
    typeof valeur === "string" &&
    (PALIERS_CLIENT as readonly string[]).includes(valeur)
  );
}

/** Renvoie les {variables} du texte qui ne font pas partie des variables connues. */
export function variablesInconnues(texte: string): string[] {
  const trouvees: string[] = [];
  for (const m of texte.matchAll(ACCOLADES)) {
    const connue = (VARIABLES as readonly string[]).includes(m[1]);
    if (!connue && !trouvees.includes(m[0])) trouvees.push(m[0]);
  }
  return trouvees;
}

function messageVariables(inconnues: string[]): string {
  const possibles = VARIABLES.map((v) => `{${v}}`).join(", ");
  const s = inconnues.length > 1 ? "s" : "";
  return `Variable${s} inconnue${s} : ${inconnues.join(", ")}. Variables possibles : ${possibles}.`;
}

export function validerModele(brut: {
  subject: unknown;
  body: unknown;
}): ResultatModele {
  const subject = typeof brut.subject === "string" ? brut.subject.trim() : "";
  const body =
    typeof brut.body === "string"
      ? brut.body.replace(/\r\n/g, "\n").trim()
      : "";
  const errors: ErreursModele = {};

  if (subject === "") {
    errors.subject = "Indiquez l’objet du message.";
  } else if (subject.length > MAX_OBJET) {
    errors.subject = `L’objet est trop long (${MAX_OBJET} caractères maximum).`;
  } else if (/[\r\n]/.test(subject)) {
    errors.subject = "L’objet doit tenir sur une seule ligne.";
  } else {
    const inconnues = variablesInconnues(subject);
    if (inconnues.length > 0) errors.subject = messageVariables(inconnues);
  }

  if (body === "") {
    errors.body = "Écrivez le texte du message.";
  } else if (body.length > MAX_CORPS) {
    errors.body = `Le texte est trop long (${MAX_CORPS} caractères maximum).`;
  } else {
    const inconnues = variablesInconnues(body);
    if (inconnues.length > 0) errors.body = messageVariables(inconnues);
  }

  if (errors.subject || errors.body) return { ok: false, errors };
  return { ok: true, value: { subject, body } };
}

/** Le modèle réellement utilisé pour un palier : celui de l'entreprise, sinon celui par défaut. */
export function modeleEffectif(
  palier: PalierClient,
  lignes: LigneModele[]
): { modele: Modele; actif: boolean; personnalise: boolean } {
  const defaut = MODELES_PAR_DEFAUT[palier];
  const ligne = lignes.find((l) => l.step === palier);
  if (!ligne) return { modele: defaut, actif: true, personnalise: false };

  return {
    modele: { subject: ligne.subject, body: ligne.body },
    actif: ligne.enabled !== false,
    personnalise: ligne.subject !== defaut.subject || ligne.body !== defaut.body,
  };
}

/** Tous les paliers, sauf ceux que l'entreprise a désactivés. */
export function paliersActifsDepuis(
  desactives: readonly string[]
): Set<PalierClient> {
  return new Set(PALIERS_CLIENT.filter((p) => !desactives.includes(p)));
}