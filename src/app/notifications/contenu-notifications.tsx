"use client";

import { useState } from "react";
import { pluriel } from "@/lib/dashboard/situation";
import { ListeNotifications, useNotifications } from "./liste";
import { toutMarquerLu } from "./magasin";

export default function ContenuNotifications() {
  const { nonLues } = useNotifications();
  const [filtre, setFiltre] = useState<"toutes" | "non-lues">("toutes");

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-base text-muted">
            {nonLues > 0
              ? `Vous avez ${pluriel(nonLues, "notification")} non lue${nonLues > 1 ? "s" : ""}.`
              : "Tout est lu."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void toutMarquerLu()}
          disabled={nonLues === 0}
          className="inline-flex h-12 items-center justify-center rounded-xl border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50"
        >
          Tout marquer comme lu
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl bg-surface shadow-sm">
        <div
          role="tablist"
          aria-label="Filtre des notifications"
          className="flex gap-1 border-b border-line p-2"
        >
          {(
            [
              ["toutes", "Toutes"],
              ["non-lues", "Non lues"],
            ] as const
          ).map(([id, libelle]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={filtre === id}
              onClick={() => setFiltre(id)}
              className={`h-9 rounded-lg px-4 text-sm font-semibold ${
                filtre === id ? "bg-subtle text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {libelle}
            </button>
          ))}
        </div>
        <ListeNotifications seulementNonLues={filtre === "non-lues"} />
      </section>

      <p className="text-xs text-faint">
        Les notifications sont conservées environ 90 jours.
      </p>
    </>
  );
}