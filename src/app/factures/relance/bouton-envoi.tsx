"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { envoyerRelance, type ResultatRelance } from "./envoyer";

export default function BoutonEnvoi({
  invoiceId,
  destinataire,
  modeTest,
}: {
  invoiceId: string;
  destinataire: string;
  modeTest: boolean;
}) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState(false);
  const [resultat, setResultat] = useState<ResultatRelance | null>(null);
  const [enCours, demarrer] = useTransition();

  function envoyer() {
    demarrer(async () => {
      const r = await envoyerRelance(invoiceId);
      setResultat(r);
      setConfirmation(false);
      router.refresh();
    });
  }

  if (!confirmation) {
    return (
      <div>
        {resultat && !resultat.ok && (
          <p
            role="alert"
            className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
          >
            {resultat.message}
          </p>
        )}
        {resultat && resultat.ok && (
          <p
            role="status"
            className="mb-3 rounded-xl bg-emerald-50 px-4 py-3 text-base text-emerald-800"
          >
            {resultat.message}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setResultat(null);
            setConfirmation(true);
          }}
          className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
        >
          Envoyer la relance
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
      <p className="text-base font-semibold text-[#0f1f3d]">
        Confirmer l&apos;envoi de cette relance ?
      </p>
      <p className="mt-2 text-base text-slate-700">
        {modeTest
          ? `Mode test : le message sera envoyé à votre adresse de test, pas à ${destinataire}. Le client ne recevra rien.`
          : `Le message sera envoyé à ${destinataire}. Cette action ne peut pas être annulée.`}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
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
          onClick={envoyer}
          disabled={enCours}
          className="h-12 rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {enCours ? "Envoi en cours..." : "Oui, envoyer"}
        </button>
      </div>
    </div>
  );
}