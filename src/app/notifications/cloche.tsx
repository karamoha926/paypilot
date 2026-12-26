"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icone } from "@/app/icone";
import { pluriel } from "@/lib/dashboard/situation";
import { libelleBadge } from "@/lib/notifications/rendu";
import { ListeNotifications, useNotifications } from "./liste";
import { toutMarquerLu } from "./magasin";

export default function Cloche() {
  const [ouvert, setOuvert] = useState(false);
  const { nonLues } = useNotifications();
  const racine = useRef<HTMLDivElement>(null);
  const idPanneau = useId();
  const badge = libelleBadge(nonLues);

  useEffect(() => {
    if (!ouvert) return;
    const surClic = (e: PointerEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) setOuvert(false);
    };
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("pointerdown", surClic);
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("pointerdown", surClic);
      document.removeEventListener("keydown", surTouche);
    };
  }, [ouvert]);

  return (
    <div ref={racine} className="relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-controls={idPanneau}
        aria-label={nonLues > 0 ? `Notifications, ${pluriel(nonLues, "non lue")}` : "Notifications"}
        className="relative flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-canvas hover:text-ink"
      >
        <Icone nom="notifications" className="h-5 w-5" />
        {badge && (
          <span
            aria-hidden="true"
            className="absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger-solid px-1 text-[11px] font-bold leading-none text-white ring-2 ring-surface"
          >
            {badge}
          </span>
        )}
      </button>

      {ouvert && (
        <div
          id={idPanneau}
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-2 top-14 z-50 flex max-h-[calc(100dvh-8rem)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl md:inset-x-auto md:left-24 md:top-3 md:max-h-[calc(100dvh-1.5rem)] md:w-96 lg:left-[17rem]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="text-base font-bold text-ink">Notifications</h2>
            <button
              type="button"
              onClick={() => void toutMarquerLu()}
              disabled={nonLues === 0}
              className="min-h-9 rounded-lg px-2 text-sm font-semibold text-brand-text hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
            >
              Tout marquer comme lu
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ListeNotifications limite={15} surNavigation={() => setOuvert(false)} />
          </div>
          <Link
            href="/notifications"
            onClick={() => setOuvert(false)}
            className="flex min-h-12 items-center justify-center border-t border-line text-sm font-semibold text-brand-text hover:bg-canvas"
          >
            Voir toutes les notifications
          </Link>
        </div>
      )}
    </div>
  );
}