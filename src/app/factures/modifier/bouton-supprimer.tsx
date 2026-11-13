"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { supprimerFacture } from "./actions";

export default function BoutonSupprimer({
  invoiceId,
  description,
}: {
  invoiceId: string;
  description: string;
}) {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState(false);
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();

  function confirmer() {
    setErreur("");
    demarrer(async () => {
      const resultat = await supprimerFacture(invoiceId);
      if (resultat.ok) {
        router.push("/factures");
        router.refresh();
      } else {
        setErreur(resultat.message);
        setConfirmation(false);
      }
    });
  }

  if (!confirmation) {
    return (
      <div>
        {erreur && (
          <p
            role="alert"
            className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
          >
            {erreur}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setErreur("");
            setConfirmation(true);
          }}
          className="h-12 w-full rounded-xl border border-red-300 bg-white text-base font-semibold text-red-700 hover:bg-red-50"
        >
          Supprimer cette facture
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
      <p className="text-base font-semibold text-[#0f1f3d]">
        Supprimer {description} ?
      </p>
      <p className="mt-2 text-base text-slate-700">
        Cette action est définitive. Si la facture est simplement réglée,
        utilisez plutôt « Déjà payée ».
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
          onClick={confirmer}
          disabled={enCours}
          className="h-12 rounded-xl bg-red-600 text-base font-semibold text-white hover:bg-red-700 disabled:opacity-60"
        >
          {enCours ? "Suppression..." : "Oui, supprimer"}
        </button>
      </div>
    </div>
  );
}