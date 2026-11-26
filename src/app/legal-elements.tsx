import Link from "next/link";
import type { ReactNode } from "react";
import {
  CONSERVATION,
  DATE_MISE_A_JOUR,
  EDITEUR,
  PRESTATAIRES,
  champsManquants,
} from "@/lib/legal";

/** Une information légale : affichée telle quelle, ou "[À compléter]" si elle manque. */
export function Valeur({ texte }: { texte: string }) {
  if (texte.trim() !== "") return <>{texte}</>;
  return (
    <mark className="rounded bg-amber-100 px-1 text-amber-900">[À compléter]</mark>
  );
}

function BandeauProvisoire() {
  const manquants = champsManquants(EDITEUR, CONSERVATION, PRESTATAIRES);
  if (manquants.length === 0) return null;
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <p className="text-base text-[#0f1f3d]">
        <strong>Version provisoire.</strong> Certaines informations légales
        restent à compléter avant l’ouverture du service à de vraies entreprises.
      </p>
      <details className="mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-emerald-700">
          Voir ce qui manque ({manquants.length})
        </summary>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          {manquants.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold text-[#0f1f3d]">{titre}</h2>
      <div className="mt-3 space-y-3 text-base text-slate-700">{children}</div>
    </section>
  );
}

export function PageLegale({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <div className="space-y-5">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h1 className="text-2xl font-bold text-[#0f1f3d]">{titre}</h1>
            <p className="mt-1 text-sm text-slate-500">
              Dernière mise à jour : {DATE_MISE_A_JOUR}
            </p>
          </div>
          <BandeauProvisoire />
          {children}
          <Link
            href="/"
            className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
          >
            Retour à l’accueil
          </Link>
        </div>
      </div>
    </main>
  );
}