"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "@/app/logo";
import { NAV_LIENS, type Cta } from "@/lib/offre";

const LIEN =
  "rounded-lg px-3 py-2 text-base font-semibold text-body transition-colors hover:bg-subtle hover:text-ink";
const BOUTON_CTA =
  "inline-flex h-11 items-center justify-center rounded-xl bg-brand px-4 text-base font-semibold text-white hover:bg-brand-hover";

function LienCta({ cta, className, onClick }: { cta: Cta; className: string; onClick?: () => void }) {
  if (cta.href.startsWith("/")) {
    return (
      <Link href={cta.href} className={className} onClick={onClick}>
        {cta.libelleCourt}
      </Link>
    );
  }
  return (
    <a href={cta.href} className={className} onClick={onClick}>
      {cta.libelleCourt}
    </a>
  );
}

export default function EnTete({ cta }: { cta: Cta }) {
  const [ouvert, setOuvert] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-surface/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="Paypilot, accueil">
          <Logo taille={36} />
        </Link>

        <nav aria-label="Navigation du site" className="hidden items-center gap-1 md:flex">
          {NAV_LIENS.map((lien) => (
            <a key={lien.href} href={lien.href} className={LIEN}>
              {lien.libelle}
            </a>
          ))}
          <Link
            href="/connexion"
            className="ml-2 inline-flex h-11 items-center rounded-xl border border-line-strong px-4 text-base font-semibold text-ink hover:bg-canvas"
          >
            Connexion
          </Link>
          <LienCta cta={cta} className={`${BOUTON_CTA} ml-1`} />
        </nav>

        <button
          type="button"
          onClick={() => setOuvert((o) => !o)}
          aria-expanded={ouvert}
          aria-controls="menu-mobile"
          aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong md:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {ouvert ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {ouvert && (
        <nav
          id="menu-mobile"
          aria-label="Menu"
          className="border-t border-line bg-surface px-4 pb-4 md:hidden"
        >
          <ul className="space-y-1 pt-2">
            {NAV_LIENS.map((lien) => (
              <li key={lien.href}>
                <a
                  href={lien.href}
                  onClick={() => setOuvert(false)}
                  className="flex min-h-12 items-center rounded-lg px-3 text-lg font-semibold text-ink hover:bg-subtle"
                >
                  {lien.libelle}
                </a>
              </li>
            ))}
            <li>
              <Link
                href="/connexion"
                className="flex min-h-12 items-center rounded-lg px-3 text-lg font-semibold text-ink hover:bg-subtle"
              >
                Connexion
              </Link>
            </li>
          </ul>
          <div className="mt-3">
            <LienCta
              cta={cta}
              onClick={() => setOuvert(false)}
              className={`${BOUTON_CTA} h-12 w-full text-lg`}
            />
          </div>
        </nav>
      )}
    </header>
  );
}