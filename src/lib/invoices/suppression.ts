/**
 * Une facture ne peut pas être supprimée si un message a déjà été envoyé
 * (ou est en cours d'envoi) pour elle : on garde l'historique.
 */
export function peutSupprimerFacture(statutsRelances: string[]): boolean {
  return !statutsRelances.some(
    (statut) => statut === "envoyee" || statut === "envoi_en_cours"
  );
}