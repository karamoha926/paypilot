"use client";

import { useActionState } from "react";
import Link from "next/link";
import { creerFacture, type EtatFormulaire } from "./actions";

const ETAT_INITIAL: EtatFormulaire = {
  ok: false,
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
const CHOIX =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-4 py-2 text-base text-[#0f1f3d] has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50";

export default function FormulaireFacture() {
  const [etat, action, enCours] = useActionState(creerFacture, ETAT_INITIAL);
  const v = etat.values;
  const e = etat.errors;
  const direction = v.direction === "a_payer" ? "a_payer" : "a_encaisser";

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">Ajouter une facture</h1>
      <p className="mt-2 text-base text-slate-600">
        Quelques informations suffisent.
      </p>

      {etat.ok && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-base text-emerald-800"
        >
          {etat.message} Vous pouvez en ajouter une autre.
        </p>
      )}
      {!etat.ok && etat.message && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
        >
          {etat.message}
        </p>
      )}

      <form key={etat.envoi} action={action} noValidate className="mt-6 space-y-5">
        <fieldset>
          <legend className={LABEL}>Type de facture</legend>
          <div className="space-y-2">
            <label className={CHOIX}>
              <input
                type="radio"
                name="direction"
                value="a_encaisser"
                defaultChecked={direction === "a_encaisser"}
                className="h-5 w-5 accent-emerald-600"
              />
              <span>À encaisser : une facture que j’ai envoyée à un client</span>
            </label>
            <label className={CHOIX}>
              <input
                type="radio"
                name="direction"
                value="a_payer"
                defaultChecked={direction === "a_payer"}
                className="h-5 w-5 accent-emerald-600"
              />
              <span>À payer : une facture reçue d’un fournisseur</span>
            </label>
          </div>
          <MessageErreur texte={e.direction} />
        </fieldset>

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
            placeholder="Ex. Dupont SARL"
            className={classeChamp(e.contactName)}
          />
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
            placeholder="compta@dupont.fr"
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
            placeholder="Ex. F-2026-001"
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
            placeholder="1250,50"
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
          {enCours ? "Enregistrement..." : "Enregistrer la facture"}
        </button>
      </form>

      <Link
        href="/factures/import"
        className="mt-4 flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Importer plusieurs factures (fichier CSV)
      </Link>
      <p className="mt-6 text-center text-base">
        <Link href="/" className="font-semibold text-emerald-700 underline">
          Retour à l’accueil
        </Link>
      </p>
    </div>
  );
}