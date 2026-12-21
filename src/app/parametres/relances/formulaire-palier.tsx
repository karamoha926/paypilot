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
  "w-full rounded-xl border bg-surface px-4 text-base text-ink focus:outline-none focus:ring-2";

function classe(erreur?: string) {
  return erreur
    ? `${BASE} border-danger-solid focus:border-danger-solid focus:ring-danger-solid/30`
    : `${BASE} border-line-strong focus:border-brand focus:ring-brand/30`;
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
    <section className="rounded-2xl bg-surface p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">{titre}</h2>
          <p className="text-sm text-muted">{declencheur}</p>
        </div>
        {personnalise && (
          <span className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-text">
            Personnalisé
          </span>
        )}
      </div>

      {etat.message && (
        <p
          role={etat.ok ? "status" : "alert"}
          className={`mt-3 rounded-xl px-4 py-3 text-base ${
            etat.ok ? "bg-brand-soft text-brand-text" : "bg-danger-soft text-danger"
          }`}
        >
          {etat.message}
        </p>
      )}

      <form key={etat.envoi} action={action} noValidate className="mt-4 space-y-4">
        <input type="hidden" name="step" value={step} />

        <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line-strong px-4 py-2 text-base text-ink has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
          <input
            type="checkbox"
            name="enabled"
            defaultChecked={v.enabled}
            className="h-5 w-5 accent-brand"
          />
          <span>Activé : la tâche du matin prépare ce message</span>
        </label>

        <div>
          <label
            htmlFor={`objet-${step}`}
            className="mb-1 block text-sm font-semibold text-ink"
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
            <p role="alert" className="mt-1 text-sm text-danger">
              {etat.errors.subject}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`texte-${step}`}
            className="mb-1 block text-sm font-semibold text-ink"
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
            <p role="alert" className="mt-1 text-sm text-danger">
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
            className="h-12 rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {enCours ? "Enregistrement..." : "Enregistrer"}
          </button>
          <button
            type="submit"
            name="action"
            value="reset"
            disabled={enCours}
            className="h-12 rounded-xl border border-line-strong bg-surface text-base font-semibold text-ink hover:bg-canvas disabled:opacity-60"
          >
            Revenir au texte par défaut
          </button>
        </div>
      </form>

      <details className="mt-4">
        <summary className="flex min-h-12 cursor-pointer items-center text-base font-semibold text-brand-text">
          Voir un exemple de message enregistré
        </summary>
        <div className="mt-2 rounded-xl bg-canvas p-4">
          <p className="text-sm text-faint">Objet</p>
          <p className="text-base font-semibold text-ink">{exempleSujet}</p>
          <div className="mt-3 whitespace-pre-wrap text-base text-ink">
            {exempleTexte}
          </div>
        </div>
      </details>
    </section>
  );
}