"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import Logo from "@/app/logo";
import { useToast } from "@/app/messages/toasts";
import Cloche from "@/app/notifications/cloche";
import { useNotifications } from "@/app/notifications/liste";
import { demarrer, ecouterNouvelles } from "@/app/notifications/magasin";
import { pluriel } from "@/lib/dashboard/situation";
import {
  ONGLETS_MOBILE,
  cleActive,
  elementsVisibles,
  indiceOnglet,
  initiales,
  navigationVisible,
  ongletActif,
  type ElementNavigation,
} from "@/lib/navigation";
import { libelleBadge } from "@/lib/notifications/rendu";
import { IconeNavigation } from "./icones";

type Props = {
  prenom: string | null;
  entreprise: string;
  email: string | null;
};

const BASE_RUBRIQUE =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-base font-medium md:justify-center lg:justify-start";

/** Le logo seul, pour la barre étroite des tablettes. */
function MarqueLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="36" height="36">
      <rect width="40" height="40" rx="10" fill="#0f1f3d" stroke="rgb(148 163 184 / 0.35)" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="10" fill="#059669" />
      <text
        x="20"
        y="25"
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
        fill="#ffffff"
        fontFamily="Inter, system-ui, sans-serif"
      >
        €
      </text>
    </svg>
  );
}

/** La pastille rouge sur l'icône de la rubrique Notifications. */
function PastilleNonLues() {
  const { nonLues } = useNotifications();
  const texte = libelleBadge(nonLues);
  if (!texte) return null;
  return (
    <>
      <span
        aria-hidden="true"
        className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-solid px-1 text-[10px] font-bold leading-none text-white"
      >
        {texte}
      </span>
      <span className="sr-only">, {pluriel(nonLues, "non lue")}</span>
    </>
  );
}

function Rubrique({ e, actif }: { e: ElementNavigation; actif: boolean }) {
  if (!e.disponible) {
    return (
      <span
        aria-disabled="true"
        title="Bientôt disponible"
        className={`${BASE_RUBRIQUE} cursor-default text-faint opacity-70`}
      >
        <IconeNavigation nom={e.cle} className="h-5 w-5 shrink-0" />
        <span className="hidden lg:inline">{e.libelle}</span>
        <span className="sr-only lg:hidden">{e.libelle}</span>
        <span className="ml-auto hidden rounded-full bg-subtle px-2 py-0.5 text-xs font-semibold text-muted lg:inline">
          Bientôt
        </span>
        <span className="sr-only">, bientôt disponible</span>
      </span>
    );
  }
  return (
    <Link
      href={e.href}
      title={e.libelle}
      aria-current={actif ? "page" : undefined}
      className={`${BASE_RUBRIQUE} ${
        actif ? "bg-brand-soft text-brand-text" : "text-muted hover:bg-canvas hover:text-ink"
      }`}
    >
      <span className="relative shrink-0">
        <IconeNavigation nom={e.cle} className="h-5 w-5" />
        {e.cle === "notifications" && <PastilleNonLues />}
      </span>
      <span className="hidden lg:inline">{e.libelle}</span>
      <span className="sr-only lg:hidden">{e.libelle}</span>
    </Link>
  );
}

export default function NavigationApplication({ prenom, entreprise, email }: Props) {
  const chemin = usePathname();
  const { afficher } = useToast();

  // Démarre le suivi des notifications ; les importantes qui arrivent s'affichent aussi en message.
  useEffect(() => {
    demarrer();
    return ecouterNouvelles((n) => {
      if (n.niveau === "important") {
        afficher(n.ton === "danger" ? "erreur" : "info", `${n.titre}. ${n.texte}`);
      }
    });
  }, [afficher]);

  if (!navigationVisible(chemin)) return null;

  const cle = cleActive(chemin);
  const onglet = ongletActif(chemin);
  const position = onglet ? indiceOnglet(onglet) : -1;

  const elements = elementsVisibles();
  const principal = elements.filter((e) => e.groupe === "principal");
  const compte = elements.filter((e) => e.groupe === "compte");

  const ligne1 = prenom ?? entreprise;
  const ligne2 = prenom ? entreprise : (email ?? "");

  return (
    <>
      {/* ---------- Téléphone : barre du haut avec la cloche ---------- */}
      <header
        data-barre-haute="true"
        className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-surface px-4 md:hidden"
      >
        <Link href="/" aria-label="Paypilot, tableau de bord">
          <Logo taille={28} />
        </Link>
        <Cloche />
      </header>

      {/* ---------- Tablette et ordinateur : barre latérale ---------- */}
      <aside
        data-navigation-laterale="true"
        className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r border-line bg-surface md:flex lg:w-64"
      >
        <div className="flex shrink-0 flex-col items-center gap-1 px-3 py-3 lg:h-16 lg:flex-row lg:justify-between lg:gap-0 lg:py-0 lg:pl-4 lg:pr-3">
          <Link href="/" aria-label="Paypilot, tableau de bord">
            <span className="hidden lg:block">
              <Logo taille={32} />
            </span>
            <span className="lg:hidden">
              <MarqueLogo />
            </span>
          </Link>
          <Cloche />
        </div>

        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 pb-3">
          <ul className="space-y-1">
            {principal.map((e) => (
              <li key={e.cle}>
                <Rubrique e={e} actif={cle === e.cle} />
              </li>
            ))}
          </ul>
          {compte.length > 0 && (
            <>
              <p className="mb-1 mt-6 hidden px-3 text-xs font-semibold uppercase tracking-wide text-faint lg:block">
                Compte
              </p>
              <hr className="my-3 border-line lg:hidden" />
              <ul className="space-y-1">
                {compte.map((e) => (
                  <li key={e.cle}>
                    <Rubrique e={e} actif={cle === e.cle} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>

        <div className="shrink-0 border-t border-line p-3">
          <div className="flex items-center gap-1">
            <Link
              href="/parametres/compte"
              aria-label={`Mon compte : ${ligne1}`}
              title="Mon compte"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 hover:bg-canvas md:justify-center lg:justify-start"
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-base font-bold text-brand-text"
              >
                {initiales(prenom, entreprise)}
              </span>
              <span className="hidden min-w-0 lg:block">
                <span className="block truncate text-sm font-semibold text-ink">{ligne1}</span>
                <span className="block truncate text-xs text-muted">{ligne2}</span>
              </span>
            </Link>
            <form action="/auth/deconnexion" method="post" className="hidden lg:block">
              <button
                type="submit"
                aria-label="Se déconnecter"
                title="Se déconnecter"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-canvas hover:text-ink"
              >
                <IconeNavigation nom="deconnexion" className="h-5 w-5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ---------- Téléphone : barre du bas ---------- */}
      <div aria-hidden="true" className="h-[calc(4.25rem_+_env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="relative mx-auto max-w-xl">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-0 top-0 h-0.5 w-1/4 bg-brand transition-all duration-300 motion-reduce:transition-none ${
              position >= 0 ? "opacity-100" : "opacity-0"
            }`}
            style={{ transform: `translateX(${Math.max(position, 0) * 100}%)` }}
          />
          <ul className="grid grid-cols-4">
            {ONGLETS_MOBILE.map((t) => {
              const actif = onglet === t.id;
              return (
                <li key={t.id}>
                  <Link
                    href={t.href}
                    aria-current={actif ? "page" : undefined}
                    className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                      actif ? "text-brand-text" : "text-faint"
                    }`}
                  >
                    <IconeNavigation nom={t.id === "reglages" ? "tableau" : t.id} className="h-6 w-6" />
                    {t.libelle}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </>
  );
}