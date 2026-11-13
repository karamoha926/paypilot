"use client";

import { useActionState } from "react";
import Link from "next/link";
import { modifierFacture, type EtatModification } from "./actions";

const ETAT_INITIAL: EtatModification = {
  message: "",
  errors: {},
  values: {},
  envoi: 0,
};

const BASE =
  "h-12 w-full rounded-xl border bg-white px-4 text-base text-[#0f1f3d] placeholder:text-slate-400 focus:outline-none focus:ring-2";

function classeChamp(erreur?: string) {
  return erreur
    ? `${BASE} border-red-500 focus:border-red-500 focus:ring-red-500/30`
    : `${BASE} border-slate-300 focus:border-emerald-600 focus:ring-emerald-600/30`;
}

function MessageErreur({ texte }: { texte?: string }) {
  if (!texte) return null;
  return (
    <p role="alert" className="mt-1 text-sm text-red-700">
      {texte}
    </p>
  );
}

const LABEL = "mb-1 block text-sm font-semibold text-[#0f1f3d]";

export default function FormulaireModification({
  invoiceId,
  typeLibelle,
  initial,
}: {
  invoiceId: string;
  typeLibelle: string;
  initial: Record<string, string>;
}) {
  const [etat, action, enCours] = useActionState(modifierFacture, ETAT_INITIAL);
  // Après un envoi, on garde ce que l'utilisateur a tapé ; sinon, les valeurs de la facture.
  const v = etat.envoi > 0 ? etat.values : initial;
  const e = etat.errors;

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">Modifier la facture</h1>
      <p className="mt-2 text-base text-slate-600">Type : {typeLibelle}</p>

      {etat.message && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
        >
          {etat.message}
        </p>
      )}

      <form key={etat.envoi} action={action} noValidate className="mt-6 space-y-5">
        <input type="hidden" name="facture" value={invoiceId} />

        <div>
          <label htmlFor="contactName" className={LABEL}>
            Nom du client ou du fournisseur
          </label>
          <input
            id="contactName"
            name="contactName"
            type="text"
            autoComplete="off"
            defaultValue={v.contactName ?? ""}
            className={classeChamp(e.contactName)}
          />
          <p className="mt-1 text-sm text-slate-500">
            Si vous changez ce nom, la facture est rattachée au client portant
            ce nouveau nom. Ses autres factures ne bougent pas.
          </p>
          <MessageErreur texte={e.contactName} />
        </div>

        <div>
          <label htmlFor="contactEmail" className={LABEL}>
            Son adresse email (facultatif)
          </label>
          <input
            id="contactEmail"
            name="contactEmail"
            type="email"
            autoComplete="off"
            defaultValue={v.contactEmail ?? ""}
            className={classeChamp(e.contactEmail)}
          />
          <MessageErreur texte={e.contactEmail} />
        </div>

        <div>
          <label htmlFor="number" className={LABEL}>
            Numéro de la facture
          </label>
          <input
            id="number"
            name="number"
            type="text"
            autoComplete="off"
            defaultValue={v.number ?? ""}
            className={classeChamp(e.number)}
          />
          <MessageErreur texte={e.number} />
        </div>

        <div>
          <label htmlFor="amount" className={LABEL}>
            Montant en euros
          </label>
          <input
            id="amount"
            name="amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            defaultValue={v.amount ?? ""}
            className={classeChamp(e.amount)}
          />
          <MessageErreur texte={e.amount} />
        </div>

        <div>
          <label htmlFor="dueDate" className={LABEL}>
            Date d’échéance
          </label>
          <input
            id="dueDate"
            name="dueDate"
            type="date"
            defaultValue={v.dueDate ?? ""}
            className={classeChamp(e.dueDate)}
          />
          <MessageErreur texte={e.dueDate} />
        </div>

        <div>
          <label htmlFor="issueDate" className={LABEL}>
            Date d’émission (facultatif)
          </label>
          <input
            id="issueDate"
            name="issueDate"
            type="date"
            defaultValue={v.issueDate ?? ""}
            className={classeChamp(e.issueDate)}
          />
          <MessageErreur texte={e.issueDate} />
        </div>

        <button
          type="submit"
          disabled={enCours}
          className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {enCours ? "Enregistrement..." : "Enregistrer les modifications"}
        </button>
      </form>

      <Link
        href="/factures"
        className="mt-4 flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Annuler
      </Link>
    </div>
  );
}