import { timingSafeEqual } from "node:crypto";

const LONGUEUR_MINIMALE = 32;

/**
 * Vérifie l'en-tête "Authorization: Bearer <secret>" de la tâche quotidienne.
 * Refuse tout si le secret n'est pas configuré ou trop court (par défaut : fermé).
 * La comparaison est faite en temps constant.
 */
export function verifierSecretCron(
  entete: string | null,
  secret: string | undefined
): boolean {
  if (!secret || secret.length < LONGUEUR_MINIMALE) return false;
  if (!entete) return false;

  const attendu = Buffer.from(`Bearer ${secret}`);
  const recu = Buffer.from(entete);
  return recu.length === attendu.length && timingSafeEqual(recu, attendu);
}