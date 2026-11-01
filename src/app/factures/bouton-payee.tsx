"use client";

import { useState, useTransition } from "react";
import { marquerPayee } from "./actions";

export default function BoutonPayee({
  invoiceId,
  description,
}: {
  invoiceId: string;
  description: string;
}) {
  const [confirmation, setConfirmation] = useState(false);
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();

  function confirmer() {
    setErreur("");
    demarrer(async () => {
      const resultat = await marquerPayee(invoiceId);
      if (!resultat.ok) {
        setErreur(resultat.message);
        setConfirmation(false);
      }
    });
  }

  if (!confirmation) {
    return (
      <div className="mt-3">
        <button
          type="button"
          onClick={() => {
            setErreur("");
            setConfirmation(true);
          }}
          className="h-12 w-full rounded-xl border border-emerald-600 text-base font-semibold text-emerald-700 hover:bg-emerald-50"
        >
          Déjà payée
        </button>
        {erreur && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {erreur}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-xl bg-emerald-50 p-3">
      <p className="text-base text-[#0f1f3d]">
        Confirmer que {description} est payée ? Elle disparaîtra de la liste et
        plus aucun rappel ne sera envoyé pour elle.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setConfirmation(false)}
          disabled={enCours}
          className="h-12 rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] disabled:opacity-60"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={confirmer}
          disabled={enCours}
          className="h-12 rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {enCours ? "Enregistrement..." : "Oui, payée"}
        </button>
      </div>
    </div>
  );
}