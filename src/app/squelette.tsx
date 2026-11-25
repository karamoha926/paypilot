/** Formes grises affichées pendant le chargement d'une page. */
export default function Squelette() {
  return (
    <div role="status" aria-label="Chargement en cours" className="space-y-5">
      <div className="squelette h-8 w-2/3 rounded-xl" />
      <div className="squelette h-36 rounded-2xl" />
      <div className="squelette h-28 rounded-2xl" />
      <div className="squelette h-28 rounded-2xl" />
    </div>
  );
}