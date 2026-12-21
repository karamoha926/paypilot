"use client";

import { useActionState } from "react";
import { supprimerMonCompte, type EtatSuppression } from "./actions";

const ETAT_INITIAL: EtatSuppression = { message: "", envoi: 0 };

export default function SuppressionCompte() {
  const [etat, action, enCours] = useActionState(supprimerMonCompte, ETAT_INITIAL);

  return (
    <form key={etat.envoi} action={action} className="space-y-3">
      {etat.message && (
        <p
          role="alert"
          className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
        >
          {etat.message}
        </p>
      )}
      <div>
        <label
          htmlFor="confirmation"
          className="mb-1 block text-sm font-semibold text-ink"
        >
          Pour confirmer, tapez le mot SUPPRIMER
        </label>
        <input
          id="confirmation"
          name="confirmation"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          className="h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-base text-ink focus:border-danger-solid focus:outline-none focus:ring-2 focus:ring-danger-solid/30"
        />
      </div>
      <button
        type="submit"
        disabled={enCours}
        className="h-12 w-full rounded-xl bg-danger-solid text-base font-semibold text-white hover:bg-danger-solid-hover disabled:opacity-60"
      >
        {enCours ? "Suppression..." : "Supprimer définitivement mon compte"}
      </button>
    </form>
  );
}