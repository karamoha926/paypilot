"use client";

import { useState } from "react";
import {
  PERIODES,
  echelleGraphique,
  type PeriodeGraphique,
  type SerieEncaissements,
} from "@/lib/dashboard/encaissements";
import { pluriel } from "@/lib/dashboard/situation";
import { formatCents } from "@/lib/money";

const LARGEUR = 640;
const HAUTEUR = 240;
const MARGE = { haut: 12, bas: 30, gauche: 58, droite: 8 };
const EUROS = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export default function GraphiqueEncaissements({
  series,
  titre = "Encaissements",
}: {
  series: Record<PeriodeGraphique, SerieEncaissements>;
  titre?: string;
}) {
  const [periode, setPeriode] = useState<PeriodeGraphique>("30j");
  const [choix, setChoix] = useState<{ periode: PeriodeGraphique; index: number } | null>(null);

  const serie = series[periode];
  const selection = choix && choix.periode === periode ? (serie.points[choix.index] ?? null) : null;
  const description = PERIODES.find((p) => p.id === periode)?.description ?? "";

  const echelle = echelleGraphique(Math.max(0, ...serie.points.map((p) => p.cents)));
  const zoneL = LARGEUR - MARGE.gauche - MARGE.droite;
  const zoneH = HAUTEUR - MARGE.haut - MARGE.bas;
  const n = serie.points.length;
  const bande = zoneL / n;
  const largeurBarre = Math.min(bande * 0.62, 36);
  const pas = n > 12 ? 5 : 1;
  const yDe = (cents: number) => MARGE.haut + zoneH - (cents / echelle.maxCents) * zoneH;

  const choisir = (index: number | null) =>
    setChoix(index === null ? null : { periode, index });

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-ink">{titre}</h2>
          <p className="mt-1 text-sm text-muted" aria-live="polite">
            {selection ? (
              <>
                <strong className="text-ink">{selection.detail}</strong> :{" "}
                {formatCents(selection.cents)} · {pluriel(selection.factures, "facture")}
              </>
            ) : (
              <>
                Sur {description} :{" "}
                <strong className="text-ink">{formatCents(serie.totalCents)}</strong> ·{" "}
                {pluriel(serie.facturesCount, "facture")}
              </>
            )}
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Période du graphique"
          className="grid shrink-0 grid-cols-4 gap-1 rounded-xl bg-subtle p-1"
        >
          {PERIODES.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={periode === p.id}
              onClick={() => setPeriode(p.id)}
              className={`h-9 rounded-lg px-3 text-sm font-semibold ${
                periode === p.id
                  ? "bg-surface text-ink shadow-sm"
                  : "text-muted hover:text-ink"
              }`}
            >
              {p.libelle}
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
        role="group"
        aria-label={`Graphique des encaissements sur ${description}`}
        className="mt-4 h-auto w-full"
      >
        {echelle.graduations.map((g) => (
          <g key={g}>
            <line
              x1={MARGE.gauche}
              x2={LARGEUR - MARGE.droite}
              y1={yDe(g)}
              y2={yDe(g)}
              strokeWidth="1"
              style={{ stroke: "var(--line)" }}
            />
            <text
              x={MARGE.gauche - 8}
              y={yDe(g) + 4}
              textAnchor="end"
              fontSize="11"
              style={{ fill: "var(--faint)" }}
            >
              {EUROS.format(g / 100)}
            </text>
          </g>
        ))}

        {serie.points.map((p, i) => {
          const x = MARGE.gauche + i * bande;
          const hauteur = p.cents > 0 ? Math.max((p.cents / echelle.maxCents) * zoneH, 2) : 0;
          const actif = selection?.cle === p.cle;
          return (
            <g key={p.cle}>
              {hauteur > 0 && (
                <rect
                  x={x + (bande - largeurBarre) / 2}
                  y={MARGE.haut + zoneH - hauteur}
                  width={largeurBarre}
                  height={hauteur}
                  rx="3"
                  style={{ fill: actif ? "var(--brand-hover)" : "var(--brand)" }}
                />
              )}
              <rect
                x={x}
                y={MARGE.haut}
                width={bande}
                height={zoneH}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${p.detail} : ${formatCents(p.cents)}, ${pluriel(p.factures, "facture")}`}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => choisir(i)}
                onMouseLeave={() => choisir(null)}
                onFocus={() => choisir(i)}
                onBlur={() => choisir(null)}
                onClick={() => choisir(actif ? null : i)}
              />
              {(i % pas === 0 || i === n - 1) && (
                <text
                  x={x + bande / 2}
                  y={HAUTEUR - 10}
                  textAnchor="middle"
                  fontSize="11"
                  style={{ fill: "var(--faint)" }}
                >
                  {p.libelle}
                </text>
              )}
            </g>
          );
        })}

        {serie.totalCents === 0 && (
          <text
            x={LARGEUR / 2}
            y={HAUTEUR / 2}
            textAnchor="middle"
            fontSize="14"
            style={{ fill: "var(--muted)" }}
          >
            Aucun encaissement enregistré sur cette période
          </text>
        )}
      </svg>

      <table className="sr-only">
        <caption>Encaissements sur {description}</caption>
        <thead>
          <tr>
            <th>Période</th>
            <th>Montant</th>
            <th>Factures</th>
          </tr>
        </thead>
        <tbody>
          {serie.points.map((p) => (
            <tr key={p.cle}>
              <td>{p.detail}</td>
              <td>{formatCents(p.cents)}</td>
              <td>{p.factures}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-2 text-xs text-faint">
        Factures clients, d’après la date à laquelle vous les avez marquées comme payées.
      </p>
    </section>
  );
}