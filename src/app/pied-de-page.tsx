import Link from "next/link";

/** Liens légaux, présents sur toutes les pages. */
export default function PiedDePage() {
  return (
    <footer className="px-4 pb-8 pt-2 text-center text-sm text-slate-500">
      <nav
        aria-label="Informations légales"
        className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1"
      >
        <Link href="/mentions-legales" className="inline-flex min-h-11 items-center underline">
          Mentions légales
        </Link>
        <Link href="/confidentialite" className="inline-flex min-h-11 items-center underline">
          Confidentialité
        </Link>
        <Link href="/conditions" className="inline-flex min-h-11 items-center underline">
          Conditions d’utilisation
        </Link>
      </nav>
    </footer>
  );
}