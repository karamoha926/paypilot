import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Paramètres" };

const RUBRIQUES = [
  {
    href: "/parametres/relances",
    titre: "Messages de relance",
    texte:
      "Personnalisez le texte de chaque message et choisissez ceux que Paypilot prépare.",
  },
  {
    href: "/parametres/matin",
    titre: "Que fait Paypilot chaque matin ?",
    texte:
      "Comprenez ce que Paypilot vérifie et prépare chaque jour, et ce qu’il n’envoie jamais sans vous.",
  },
  {
    href: "/parametres/compte",
    titre: "Mon compte et mes données",
    texte:
      "Votre adresse, l’apparence de l’application, l’export de vos données, la déconnexion et la suppression du compte.",
  },
  {
    href: "/aide",
    titre: "Aide et assistance",
    texte: "Les questions fréquentes et les moyens de nous contacter.",
  },
] as const;

export default function Parametres() {
  return (
    <main className="min-h-screen bg-canvas px-4 py-8">
      <div className="mx-auto w-full max-w-xl space-y-5">
        <div className="rounded-2xl bg-surface p-5 shadow-sm">
          <h1 className="text-2xl font-bold text-ink">Paramètres</h1>
          <p className="mt-1 text-base text-muted">
            Réglez Paypilot, retrouvez votre compte et obtenez de l’aide.
          </p>
        </div>
        <ul className="space-y-3">
          {RUBRIQUES.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="flex items-center justify-between gap-4 rounded-2xl bg-surface p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <span className="min-w-0">
                  <span className="block text-lg font-bold text-ink">{r.titre}</span>
                  <span className="mt-1 block text-base text-muted">{r.texte}</span>
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5 shrink-0 text-faint"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}