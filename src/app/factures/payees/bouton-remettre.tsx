"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { annulerSortie, sortieDouce } from "@/app/sortie-douce";
import { remettreAPayer } from "./actions";
import { useToast } from "@/app/messages/toasts";

export default function BoutonRemettre({
  invoiceId,
  description,
}: {
  invoiceId: string;
  description: string;
}) {
  const router = useRouter();
  const racine = useRef<HTMLDivElement>(null);
  const [confirmation, setConfirmation] = useState(false);
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();
  const { afficher } = useToast();

  function confirmer() {
    setErreur("");
    // La carte se replie tout de suite ; elle revient si l'enregistrement échoue.
    const carte = racine.current?.closest("li") ?? null;
    sortieDouce(carte);
    demarrer(async () => {
      const resultat = await remettreAPayer(invoiceId);
      if (!resultat.ok) {
        annulerSortie(carte);
        setErreur(resultat.message);
        setConfirmation(false);
      } else {
        afficher("succes", resultat.message || "Facture remise à payer.");
      }
      router.refresh();
    });
  }

  if (!confirmation) {
    return (
      <div ref={racine} className="mt-3">
        <button
          type="button"
          onClick={() => {
            setErreur("");
            setConfirmation(true);
          }}
          className="h-12 w-full rounded-xl border border-line-strong bg-surface text-base font-semibold text-ink hover:bg-canvas"
        >
          Remettre à payer
        </button>
        {erreur && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {erreur}
          </p>
        )}
      </div>
    );
  }

  return (
    <div ref={racine} className="mt-3 rounded-xl bg-brand-soft p-3">
      <p className="text-base text-ink">
        Remettre {description} à payer ? Elle réapparaîtra dans vos factures à
        suivre.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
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
          className="h-12 rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {enCours ? "Enregistrement..." : "Oui, remettre"}
        </button>
      </div>
    </div>
  );
}