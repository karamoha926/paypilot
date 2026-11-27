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
          className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
        >
          {etat.message}
        </p>
      )}
      <div>
        <label
          htmlFor="confirmation"
          className="mb-1 block text-sm font-semibold text-[#0f1f3d]"
        >
          Pour confirmer, tapez le mot SUPPRIMER
        </label>
        <input
          id="confirmation"
          name="confirmation"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0f1f3d] focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/30"
        />
      </div>
      <button
        type="submit"
        disabled={enCours}
        className="h-12 w-full rounded-xl bg-red-600 text-base font-semibold text-white hover:bg-red-700 disabled:opacity-60"
      >
        {enCours ? "Suppression..." : "Supprimer définitivement mon compte"}
      </button>
    </form>
  );
}