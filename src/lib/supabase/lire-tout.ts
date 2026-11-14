const TAILLE_PAGE = 1000;

type Reponse = { data: unknown[] | null; error: { code?: string } | null };

/**
 * Lit toutes les lignes d'une requête, page par page
 * (Supabase limite chaque réponse à 1000 lignes).
 */
export async function lireTout(
  demander: (debut: number, fin: number) => PromiseLike<Reponse>
): Promise<unknown[]> {
  const lignes: unknown[] = [];
  for (let debut = 0; ; debut += TAILLE_PAGE) {
    const { data, error } = await demander(debut, debut + TAILLE_PAGE - 1);
    if (error) {
      throw new Error(`Lecture impossible (${error.code ?? "inconnu"})`);
    }
    const page = data ?? [];
    lignes.push(...page);
    if (page.length < TAILLE_PAGE) break;
  }
  return lignes;
}