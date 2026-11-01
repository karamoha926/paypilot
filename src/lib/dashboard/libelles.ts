/** "1 facture impayée", "3 factures impayées". */
export function libelleFacturesImpayees(nombre: number): string {
  const pluriel = nombre > 1 ? "s" : "";
  return `${nombre} facture${pluriel} impayée${pluriel}`;
}