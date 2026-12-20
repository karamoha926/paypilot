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
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <span className="h-3 w-3 rounded-full bg-red-300" />
          <span className="h-3 w-3 rounded-full bg-amber-300" />
          <span className="h-3 w-3 rounded-full bg-emerald-300" />
          <span className="ml-3 truncate rounded-md bg-white px-3 py-1 text-xs text-slate-500 ring-1 ring-slate-200">
            paypilot · tableau de bord
          </span>
          <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            Données fictives
          </span>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <p className="text-sm text-slate-500">Bonjour</p>
            <p className="text-xl font-bold text-[#0f1f3d]">{DEMO.entreprise}</p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="font-bold text-red-700">
              {libelleFacturesImpayees(DEMO.factures.length)} en retard
            </p>
            <p className="mt-1 text-3xl font-bold text-red-700">
              <MontantAnime cents={DEMO_TOTAL_CENTS} />
            </p>
            <p className="text-red-700">à encaisser en retard</p>
          </div>

          <div>
            <p className="font-bold text-[#0f1f3d]">À relancer aujourd’hui</p>
            <ul className="mt-2 space-y-2">
              {aRelancer.map((f) => (
                <li
                  key={f.id}
                  className="rounded-xl border border-red-200 bg-red-50 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0f1f3d]">{f.nom}</p>
                      <p className="text-sm text-slate-600">Facture {f.numero}</p>
                    </div>
                    <p className="shrink-0 font-bold text-[#0f1f3d]">
                      {formatCents(f.montantCents)}
                    </p>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-red-700">
                    {LIBELLES_PALIERS[f.palier]} · {libelleRetard(f.joursDeRetard)}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-5 left-4 hidden items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-slate-200 sm:flex">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <IconeAccueil nom="coche" className="h-5 w-5" />
        </span>
        <span className="text-sm">
          <strong className="block text-[#0f1f3d]">
            {DEMO.factures.length} messages préparés
          </strong>
          <span className="text-slate-500">en attente de votre validation</span>
        </span>
      </div>
    </div>
  );
}