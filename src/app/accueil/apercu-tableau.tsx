import MontantAnime from "@/app/montant-anime";
import { libelleFacturesImpayees } from "@/lib/dashboard/libelles";
import { formatCents } from "@/lib/money";
import { libelleRetard } from "@/lib/invoices/dates";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import { DEMO, DEMO_TOTAL_CENTS } from "@/lib/offre";
import { IconeAccueil } from "./icones-accueil";

/** Aperçu du tableau de bord avec des données fictives (signalées comme telles). */
export default function ApercuTableau() {
  const aRelancer = DEMO.factures.slice(0, 2);

  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-slate-900/10">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-canvas px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-300" />
          <span className="h-3 w-3 rounded-full bg-amber-300" />
          <span className="h-3 w-3 rounded-full bg-emerald-300" />
          <span className="ml-3 truncate rounded-md bg-surface px-3 py-1 text-xs text-faint ring-1 ring-line">
            paypilot · tableau de bord
          </span>
          <span className="ml-auto shrink-0 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
            Données fictives
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="text-sm text-faint">Bonjour</p>
            <p className="text-xl font-bold text-ink">{DEMO.entreprise}</p>
          </div>

          <div className="rounded-xl border border-danger-line bg-danger-soft p-4">
            <p className="font-bold text-danger">
              {libelleFacturesImpayees(DEMO.factures.length)} en retard
            </p>
            <p className="mt-1 text-3xl font-bold text-danger">
              <MontantAnime cents={DEMO_TOTAL_CENTS} />
            </p>
            <p className="text-danger">à encaisser en retard</p>
          </div>

          <div>
            <p className="font-bold text-ink">À relancer aujourd’hui</p>
            <ul className="mt-2 space-y-2">
              {aRelancer.map((f) => (
                <li
                  key={f.id}
                  className="rounded-xl border border-danger-line bg-danger-soft p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{f.nom}</p>
                      <p className="text-sm text-muted">Facture {f.numero}</p>
                    </div>
                    <p className="shrink-0 font-bold text-ink">
                      {formatCents(f.montantCents)}
                    </p>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-danger">
                    {LIBELLES_PALIERS[f.palier]} · {libelleRetard(f.joursDeRetard)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 left-4 hidden items-center gap-3 rounded-xl bg-surface px-4 py-3 shadow-lg ring-1 ring-line sm:flex">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-brand-text">
          <IconeAccueil nom="coche" className="h-5 w-5" />
        </span>
        <span className="text-sm">
          <strong className="block text-ink">
            {DEMO.factures.length} messages préparés
          </strong>
          <span className="text-faint">en attente de votre validation</span>
        </span>
      </div>
    </div>
  );
}