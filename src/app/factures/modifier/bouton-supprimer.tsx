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
            className="mb-3 rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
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
          className="h-12 w-full rounded-xl border border-danger-line bg-surface text-base font-semibold text-danger hover:bg-danger-soft"
        >
          Supprimer cette facture
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-danger-line bg-danger-soft p-5">
      <p className="text-base font-semibold text-ink">
        Supprimer {description} ?
      </p>
      <p className="mt-2 text-base text-body">
        Cette action est définitive. Si la facture est simplement réglée,
        utilisez plutôt « Déjà payée ».
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setConfirmation(false)}
          disabled={enCours}
          className="h-12 rounded-xl border border-line-strong bg-surface text-base font-semibold text-ink disabled:opacity-60"
        >
          Annuler
        </button>
        <button
          type="button"
          onClick={confirmer}
          disabled={enCours}
          className="h-12 rounded-xl bg-danger-solid text-base font-semibold text-white hover:bg-danger-solid-hover disabled:opacity-60"
        >
          {enCours ? "Suppression..." : "Oui, supprimer"}
        </button>
      </div>
    </div>
  );
}