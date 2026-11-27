export const MOT_DE_CONFIRMATION = "SUPPRIMER";

/** La suppression du compte exige de taper le mot SUPPRIMER (majuscules et espaces ignorés). */
export function confirmationSuppressionValide(saisie: unknown): boolean {
  return (
    typeof saisie === "string" &&
    saisie.trim().toUpperCase() === MOT_DE_CONFIRMATION
  );
}