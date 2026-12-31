import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Menu et paramètres" };

type Rubrique = { href: string; titre: string; texte: string };

/** Sur téléphone seulement : sur ordinateur, la barre latérale montre déjà ces rubriques. */
const ACTIVITE: readonly Rubrique[] = [
  { href: "/clients", titre: "Clients", texte: "Vos clients, ce qu’ils vous doivent et leurs retards." },
  { href: "/fournisseurs", titre: "Fournisseurs", texte: "Vos fournisseurs et ce que vous leur devez." },
  { href: "/relances", titre: "Relances", texte: "Les messages à valider, envoyés ou annulés." },
  { href: "/statistiques", titre: "Statistiques", texte: "Vos encaissements et la façon dont vos clients paient." },
];

const COMPTE: readonly Rubrique[] = [
  {
    href: "/notifications",
    titre: "Notifications",
    texte: "Ce qui s’est passé : relances, paiements, échéances, incidents.",
  },
  {
    href: "/abonnement",
    titre: "Abonnement",
    texte: "Votre offre, votre consommation de factures et les moyens de paiement.",
  },
  {
    href: "/parametres/relances",
    titre: "Messages de relance",
    texte: "Personnalisez le texte de chaque message et choisissez ceux que Paypilot prépare.",
  },
  {
    href: "/parametres/matin",
    titre: "Que fait Paypilot chaque matin ?",
    texte: "Comprenez ce que Paypilot vérifie et prépare chaque jour, et ce qu’il n’envoie jamais sans vous.",
  },
  {
    href: "/parametres/compte",
    titre: "Mon compte et mes données",
    texte: "Votre prénom, l’apparence, l’export de vos données, la déconnexion et la suppression du compte.",
  },
  { href: "/aide", titre: "Aide et assistance", texte: "Les questions fréquentes et les moyens de nous contacter." },
];

function Liste({ rubriques }: { rubriques: readonly Rubrique[] }) {
  return (
    <ul className="space-y-3">
      {rubriques.map((r) => (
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
  );
}

export default function Parametres() {
  return (
    <main className="min-h-screen bg-canvas px-4 py-8">
      <div className="mx-auto w-full max-w-xl space-y-5">
        <div className="rounded-2xl bg-surface p-5 shadow-sm">
          <h1 className="text-2xl font-bold text-ink">
            <span className="md:hidden">Menu</span>
            <span className="hidden md:inline">Paramètres</span>
          </h1>
          <p className="mt-1 text-base text-muted">
            <span className="md:hidden">Toutes les rubriques de Paypilot.</span>
            <span className="hidden md:inline">
              Réglez Paypilot, retrouvez votre compte et obtenez de l’aide.
            </span>
          </p>
        </div>

        <section className="space-y-3 md:hidden">
          <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-faint">
            Mon activité
          </h2>
          <Liste rubriques={ACTIVITE} />
        </section>

        <section className="space-y-3">
          <h2 className="px-1 text-sm font-semibold uppercase tracking-wide text-faint md:hidden">
            Compte et réglages
          </h2>
          <Liste rubriques={COMPTE} />
        </section>
      </div>
    </main>
  );
}