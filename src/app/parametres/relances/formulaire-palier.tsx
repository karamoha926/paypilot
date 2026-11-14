"use client";

import { useActionState } from "react";
import {
  enregistrerPalier,
  type EtatPalier,
  type ValeursPalier,
} from "./actions";

const ETAT_INITIAL: EtatPalier = {
  ok: false,
  message: "",
  errors: {},
  values: null,
  envoi: 0,
};

const BASE =
  "w-full rounded-xl border bg-white px-4 text-base text-[#0f1f3d] focus:outline-none focus:ring-2";

function classe(erreur?: string) {
  return erreur
    ? `${BASE} border-red-500 focus:border-red-500 focus:ring-red-500/30`
    : `${BASE} border-slate-300 focus:border-emerald-600 focus:ring-emerald-600/30`;
}

export default function FormulairePalier({
  step,
  titre,
  declencheur,
  initial,
  personnalise,
  exempleSujet,
  exempleTexte,
}: {
  step: string;
  titre: string;
  declencheur: string;
  initial: ValeursPalier;
  personnalise: boolean;
  exempleSujet: string;
  exempleTexte: string;
}) {
  const [etat, action, enCours] = useActionState(enregistrerPalier, ETAT_INITIAL);
  // Après une erreur, on garde ce que l'utilisateur a tapé ; sinon, les réglages enregistrés.
  const v: ValeursPalier = !etat.ok && etat.values ? etat.values : initial;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0f1f3d]">{titre}</h2>
          <p className="text-sm text-slate-600">{declencheur}</p>
        </div>
        {personnalise && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
            Personnalisé
          </span>
        )}
      </div>

      {etat.message && (
        <p
          role={etat.ok ? "status" : "alert"}
          className={`mt-3 rounded-xl px-4 py-3 text-base ${
            etat.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
          }`}
        >
          {etat.message}
        </p>
      )}

      <form key={etat.envoi} action={action} noValidate className="mt-4 space-y-4">
        <input type="hidden" name="step" value={step} />

        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-4 py-2 text-base text-[#0f1f3d] has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={v.enabled}
            className="h-5 w-5 accent-emerald-600"
          />
          <span>Activé : la tâche du matin prépare ce message</span>
        </label>

        <div>
          <label
            htmlFor={`objet-${step}`}
            className="mb-1 block text-sm font-semibold text-[#0f1f3d]"
          >
            Objet
          </label>
          <input
            id={`objet-${step}`}
            name="subject"
            type="text"
            defaultValue={v.subject}
            className={`h-12 ${classe(etat.errors.subject)}`}
          />
          {etat.errors.subject && (
            <p role="alert" className="mt-1 text-sm text-red-700">
              {etat.errors.subject}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`texte-${step}`}
            className="mb-1 block text-sm font-semibold text-[#0f1f3d]"
          >
            Texte du message
          </label>
          <textarea
            id={`texte-${step}`}
            name="body"
            rows={10}
            defaultValue={v.body}
            className={`py-3 ${classe(etat.errors.body)}`}
          />
          {etat.errors.body && (
            <p role="alert" className="mt-1 text-sm text-red-700">
              {etat.errors.body}
            </p>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="submit"
            name="action"
            value="enregistrer"
            disabled={enCours}
            className="h-12 rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {enCours ? "Enregistrement..." : "Enregistrer"}
          </button>
          <button
            type="submit"
            name="action"
            value="reset"
            disabled={enCours}
            className="h-12 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50 disabled:opacity-60"
          >
            Revenir au texte par défaut
          </button>
        </div>
      </form>

      <details className="mt-4">
        <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-emerald-700">
          Voir un exemple de message enregistré
        </summary>
        <div className="mt-2 rounded-xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Objet</p>
          <p className="text-base font-semibold text-[#0f1f3d]">{exempleSujet}</p>
          <div className="mt-3 whitespace-pre-wrap text-base text-[#0f1f3d]">
            {exempleTexte}
          </div>
        </div>
      </details>
    </section>
  );
}