/**
 * Outils pour les montants d'argent.
 * Règle de tout le projet : un montant est TOUJOURS un nombre entier de centimes.
 * Exemple : 1 250,50 € est stocké sous la forme 125050.
 */

const ESPACES = /[\s\u00A0\u202F]/g;

/**
 * Convertit une saisie d'utilisateur ("1250,50", "1 250.5", "10 €") en centimes.
 * Renvoie null si la saisie n'est pas un montant valide strictement positif.
 * Aucun calcul à virgule : tout se fait sur des entiers.
 */
export function parseEurosToCents(saisie: string): number | null {
  const texte = saisie.replace("€", "").replace(ESPACES, "").replace(",", ".");

  if (!/^\d{1,10}(\.\d{1,2})?$/.test(texte)) {
    return null;
  }

  const [euros, decimales = ""] = texte.split(".");
  const cents = Number(euros) * 100 + Number(decimales.padEnd(2, "0"));

  return cents > 0 ? cents : null;
}

const formatEuro = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
});

/** Affiche un montant en centimes : 125050 devient "1 250,50 €". */
export function formatCents(cents: number): string {
  return formatEuro.format(cents / 100);
}