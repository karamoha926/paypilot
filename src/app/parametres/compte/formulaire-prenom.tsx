"use client";

import { useActionState, useEffect } from "react";
import { useToast } from "@/app/messages/toasts";
import { enregistrerPrenom, type EtatPrenom } from "./actions-profil";

const ETAT_INITIAL: EtatPrenom = { message: "", ok: false, envoi: 0, valeur: null };

export default function FormulairePrenom({ prenomActuel }: { prenomActuel: string }) {
  const [etat, action, enCours] = useActionState(enregistrerPrenom, ETAT_INITIAL);
  const { afficher } = useToast();

  // Le succès s'affiche en notification ; les erreurs restent sous le champ.
  useEffect(() => {
    if (etat.envoi > 0 && etat.ok) afficher("succes", etat.message);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etat.envoi]);

  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="prenom" className="mb-1 block text-sm font-semibold text-ink">
          Votre prénom
        </label>
        <input
          key={etat.envoi}
          id="prenom"
          name="prenom"
          type="text"
          autoComplete="given-name"
          maxLength={40}
          defaultValue={etat.valeur ?? prenomActuel}
          placeholder="Ex. Thomas"
          className="h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-base text-ink placeholder:text-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
      </div>
      {etat.message && !etat.ok && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
          {etat.message}
        </p>
      )}
      <button
        type="submit"
        disabled={enCours}
        className="h-12 w-full rounded-xl bg-brand px-6 text-base font-semibold text-white hover:bg-brand-hover disabled:opacity-60 sm:w-auto"
      >
        {enCours ? "Enregistrement..." : "Enregistrer"}
      </button>
    </form>
  );
}