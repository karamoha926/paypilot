/** Progression d'une animation de 0 à 1 : démarre vite, ralentit à la fin. */
export function adoucir(progression: number): number {
  const p = Number.isFinite(progression)
    ? Math.min(1, Math.max(0, progression))
    : 1;
  return 1 - Math.pow(1 - p, 3);
}

/**
 * Le montant (en centimes entiers) à afficher à un instant de l'animation.
 * À la fin (progression 1), c'est exactement le vrai montant.
 */
export function montantAnime(cents: number, progression: number): number {
  return Math.round(cents * adoucir(progression));
}