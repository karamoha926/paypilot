"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Icone } from "@/app/icone";
import { quandRelatif, type NotificationRendue, type TonNotification } from "@/lib/notifications/rendu";
import { abonner, lireEtat, lireEtatServeur, marquerLue } from "./magasin";

export function useNotifications() {
  return useSyncExternalStore(abonner, lireEtat, lireEtatServeur);
}

function useMaintenant(): number {
  const [maintenant, setMaintenant] = useState(0);
  useEffect(() => {
    const premier = window.setTimeout(() => setMaintenant(Date.now()), 0);
    const minuterie = window.setInterval(() => setMaintenant(Date.now()), 60_000);
    return () => {
      window.clearTimeout(premier);
      window.clearInterval(minuterie);
    };
  }, []);
  return maintenant;
}

const STYLE: Record<TonNotification, { puce: string; bord: string; fond: string }> = {
  danger: { puce: "bg-danger-soft text-danger", bord: "border-danger-solid", fond: "bg-danger-soft/60" },
  warning: { puce: "bg-warning-soft text-warning", bord: "border-warning", fond: "bg-warning-soft/60" },
  brand: { puce: "bg-brand-soft text-brand-text", bord: "border-brand", fond: "bg-subtle/50" },
  neutre: { puce: "bg-subtle text-muted", bord: "border-line-strong", fond: "bg-subtle/50" },
};

function Element({
  n,
  maintenant,
  surNavigation,
}: {
  n: NotificationRendue;
  maintenant: number;
  surNavigation?: () => void;
}) {
  const important = n.niveau === "important";
  const style = STYLE[n.ton];

  const contenu = (
    <>
      <span
        aria-hidden="true"
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${style.puce}`}
      >
        <Icone nom={n.icone} className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={`text-sm text-ink ${n.lue ? "font-medium" : "font-bold"}`}>
            {!n.lue && (
              <span
                role="img"
                aria-label="Non lue"
                className="mr-2 inline-block h-2 w-2 rounded-full bg-danger-solid align-middle"
              />
            )}
            {n.titre}
            {important && (
              <span className="ml-2 rounded-full bg-subtle px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                Important
              </span>
            )}
          </span>
          {maintenant > 0 && (
            <span className="shrink-0 text-xs text-faint">{quandRelatif(n.creeLe, maintenant)}</span>
          )}
        </span>
        <span className="mt-0.5 block text-sm text-muted">{n.texte}</span>
      </span>
    </>
  );

  return (
    <li
      className={`flex items-start border-l-4 ${
        important ? `${style.bord} ${style.fond}` : "border-transparent"
      } ${n.lue ? "opacity-75" : ""}`}
    >
      {n.href ? (
        <Link
          href={n.href}
          onClick={() => {
            void marquerLue(n.id);
            surNavigation?.();
          }}
          className="flex min-w-0 flex-1 gap-3 px-3 py-3 hover:bg-canvas/60"
        >
          {contenu}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 gap-3 px-3 py-3">{contenu}</div>
      )}
      {!n.lue ? (
        <button
          type="button"
          onClick={() => void marquerLue(n.id)}
          aria-label={`Marquer comme lue : ${n.titre}`}
          title="Marquer comme lue"
          className="mr-2 mt-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-canvas hover:text-ink"
        >
          <Icone nom="coche" className="h-4 w-4" />
        </button>
      ) : (
        <span aria-hidden="true" className="mr-2 w-8 shrink-0" />
      )}
    </li>
  );
}

export function ListeNotifications({
  seulementNonLues = false,
  limite,
  surNavigation,
}: {
  seulementNonLues?: boolean;
  limite?: number;
  surNavigation?: () => void;
}) {
  const { elements, pret, erreur } = useNotifications();
  const maintenant = useMaintenant();

  if (!pret) return <p className="px-4 py-6 text-sm text-muted">Chargement…</p>;
  if (erreur && elements.length === 0) {
    return (
      <p role="alert" className="px-4 py-6 text-sm text-danger">
        Impossible de charger les notifications. Réessayez dans un instant.
      </p>
    );
  }

  const filtrees = seulementNonLues ? elements.filter((n) => !n.lue) : elements;
  const visibles = limite ? filtrees.slice(0, limite) : filtrees;
  if (visibles.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-sm text-muted">
        {seulementNonLues ? "Aucune notification non lue." : "Aucune notification pour le moment."}
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {visibles.map((n) => (
        <Element key={n.id} n={n} maintenant={maintenant} surNavigation={surNavigation} />
      ))}
    </ul>
  );
}