/** Affiche des centimes comme un utilisateur les saisit : 125050 devient "1250,50". */
export function formatCentsPourSaisie(cents: number): string {
  const euros = Math.floor(cents / 100);
  const reste = cents % 100;
  return `${euros},${String(reste).padStart(2, "0")}`;
}