"use client";

import { useRef, useState, useTransition } from "react";
import { annulerSortie, sortieDouce } from "@/app/sortie-douce";
import { marquerPayee } from "./actions";
import { useToast } from "@/app/messages/toasts";

export default function BoutonPayee({
  invoiceId,
  description,
}: {
  invoiceId: string;
  description: string;
}) {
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
      const resultat = await marquerPayee(invoiceId);
      if (!resultat.ok) {
        annulerSortie(carte);
        setErreur(resultat.message);
        setConfirmation(false);
      } else {
        afficher("succes", resultat.message || "Facture marquée comme payée.");
      }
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
          className="h-12 w-full rounded-xl border border-brand text-base font-semibold text-brand-text hover:bg-brand-soft"
        >
          Déjà payée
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
        Confirmer que {description} est payée ? Elle disparaîtra de la liste et
        plus aucun rappel ne sera envoyé pour elle.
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
          {enCours ? "Enregistrement..." : "Oui, payée"}
        </button>
      </div>
    </div>
  );
}