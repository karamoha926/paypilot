"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  indiceOnglet,
  navigationVisible,
  ongletActif,
  type OngletNavigation,
} from "@/lib/navigation";

function Icone({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const ONGLETS: {
  id: OngletNavigation;
  href: string;
  libelle: string;
  icone: React.ReactNode;
}[] = [
  {
    id: "accueil",
    href: "/",
    libelle: "Accueil",
    icone: (
      <Icone>
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M5 10.5V20h5v-5h4v5h5v-9.5" />
      </Icone>
    ),
  },
  {
    id: "factures",
    href: "/factures",
    libelle: "Factures",
    icone: (
      <Icone>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </Icone>
    ),
  },
  {
    id: "ajouter",
    href: "/factures/nouvelle",
    libelle: "Ajouter",
    icone: (
      <Icone>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </Icone>
    ),
  },
  {
    id: "reglages",
    href: "/parametres/relances",
    libelle: "Réglages",
    icone: (
      <Icone>
        <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
        <circle cx="15" cy="7" r="2" />
        <circle cx="9" cy="17" r="2" />
      </Icone>
    ),
  },
];

// Simple indice d'affichage (pas une sécurité) : le cookie de session existe-t-il ?
const ecouter = () => () => {};
const lireIndice = () => document.cookie.includes("-auth-token");
const indiceServeur = () => false;

export default function BarreNavigation() {
  const chemin = usePathname();
  const connecte = useSyncExternalStore(ecouter, lireIndice, indiceServeur);

  if (!navigationVisible(chemin, connecte)) return null;
  const actif = ongletActif(chemin);
  const position = indiceOnglet(actif ?? "accueil");

  return (
    <>
      {/* Espace réservé : le contenu ne passe jamais sous la barre. */}
      <div aria-hidden="true" className="h-[calc(4.25rem_+_env(safe-area-inset-bottom))]" />
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="relative mx-auto grid max-w-xl grid-cols-4">
          {/* Le trait vert glisse jusqu'à l'onglet actif. */}
          <li
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-[3px] w-1/4 transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(${position * 100}%)` }}
          >
            <span className="mx-auto block h-full w-10 rounded-full bg-emerald-600" />
          </li>
          {ONGLETS.map((onglet) => (
            <li key={onglet.id}>
              <Link
                href={onglet.href}
                aria-current={actif === onglet.id ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                  actif === onglet.id ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                {onglet.icone}
                <span>{onglet.libelle}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}