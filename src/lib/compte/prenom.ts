export type ResultatPrenom =
  | { ok: true; valeur: string }
  | { ok: false; message: string };

const LONGUEUR_MAX = 40;
// Lettres (accents compris), espaces, tirets et apostrophes.
const MOTIF = /^[\p{L}\p{M}][\p{L}\p{M} '’-]*$/u;

/**
 * Contrôle le prénom saisi. Un champ vide est accepté : il signifie « pas de prénom ».
 * Les espaces en trop sont retirés.
 */
export function validerPrenom(saisie: unknown): ResultatPrenom {
  if (typeof saisie !== "string") {
    return { ok: false, message: "Saisie invalide." };
  }
  const propre = saisie
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (propre === "") return { ok: true, valeur: "" };
  if (Array.from(propre).length > LONGUEUR_MAX) {
    return {
      ok: false,
      message: `Votre prénom ne peut pas dépasser ${LONGUEUR_MAX} caractères.`,
    };
  }
  if (!MOTIF.test(propre)) {
    return {
      ok: false,
      message:
        "Votre prénom ne peut contenir que des lettres, des espaces, des tirets et des apostrophes.",
    };
  }
  return { ok: true, valeur: propre };
}