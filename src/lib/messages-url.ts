export type MessageUrl = { type: "succes" | "erreur" | "info"; texte: string };

/** Les messages qu'une page peut demander par l'adresse (?message=...). Liste fermée : rien d'autre n'est affiché. */
export const MESSAGES_URL: Record<string, MessageUrl> = {
  "facture-ajoutee": { type: "succes", texte: "Facture ajoutée." },
};

export function messagePourCode(code: string): MessageUrl | null {
  return Object.prototype.hasOwnProperty.call(MESSAGES_URL, code) ? MESSAGES_URL[code] : null;
}