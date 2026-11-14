"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { decoderCsv } from "@/lib/invoices/import/csv";
import { formatCents } from "@/lib/money";
import { formatDateFr } from "@/lib/invoices/affichage";
import {
  analyserImport,
  importerFactures,
  type ApercuImport,
  type ChoixType,
  type ResultatImport,
} from "./actions";

const TAILLE_MAX = 700_000;
const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const LABEL = "mb-1 block text-sm font-semibold text-[#0f1f3d]";
const BOUTON_PRINCIPAL =
  "h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 disabled:opacity-60";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50 disabled:opacity-60";

const TYPES: Record<string, string> = {
  a_encaisser: "À encaisser",
  a_payer: "À payer",
};

const pluriel = (n: number) => (n > 1 ? "s" : "");

export default function ImportClient() {
  const [cleFichier, setCleFichier] = useState(0);
  const [nomFichier, setNomFichier] = useState("");
  const [texte, setTexte] = useState("");
  const [choix, setChoix] = useState<ChoixType>("colonne");
  const [apercu, setApercu] = useState<ApercuImport | null>(null);
  const [resultat, setResultat] = useState<ResultatImport | null>(null);
  const [erreurFichier, setErreurFichier] = useState("");
  const [enCours, demarrer] = useTransition();

  function reinitialiser() {
    setApercu(null);
    setResultat(null);
    setErreurFichier("");
  }

  async function choisirFichier(e: React.ChangeEvent<HTMLInputElement>) {
    reinitialiser();
    const fichier = e.target.files?.[0];
    if (!fichier) {
      setTexte("");
      setNomFichier("");
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      setTexte("");
      setNomFichier("");
      setErreurFichier("Ce fichier est trop volumineux (700 Ko maximum).");
      return;
    }
    const octets = new Uint8Array(await fichier.arrayBuffer());
    setTexte(decoderCsv(octets));
    setNomFichier(fichier.name);
  }

  function verifier() {
    setResultat(null);
    setApercu(null);
    demarrer(async () => {
      setApercu(await analyserImport(texte, choix));
    });
  }

  function importer() {
    demarrer(async () => {
      const r = await importerFactures(texte, choix);
      setResultat(r);
      if (r.ok) {
        // Le fichier est vidé : impossible de réimporter par un second clic.
        setApercu(null);
        setTexte("");
        setNomFichier("");
        setCleFichier((n) => n + 1);
      }
    });
  }

  function autreFichier() {
    reinitialiser();
    setTexte("");
    setNomFichier("");
    setCleFichier((n) => n + 1);
  }

  return (
    <div className="space-y-5">
      <div className={CARTE}>
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Importer des factures
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Choisissez un fichier CSV exporté depuis Excel ou votre logiciel de
          facturation. Rien n’est enregistré avant votre confirmation.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="fichier" className={LABEL}>
              Fichier CSV
            </label>
            <input
              key={cleFichier}
              id="fichier"
              type="file"
              accept=".csv,.txt,text/csv"
              onChange={choisirFichier}
              className="block w-full text-base text-[#0f1f3d] file:mr-3 file:h-12 file:rounded-xl file:border-0 file:bg-slate-100 file:px-4 file:text-base file:font-semibold file:text-[#0f1f3d]"
            />
            {nomFichier && (
              <p className="mt-1 text-sm text-slate-600">
                Fichier choisi : {nomFichier}
              </p>
            )}
            {erreurFichier && (
              <p role="alert" className="mt-1 text-sm text-red-700">
                {erreurFichier}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="type" className={LABEL}>
              Type des factures
            </label>
            <select
              id="type"
              value={choix}
              onChange={(e) => {
                setChoix(e.target.value as ChoixType);
                reinitialiser();
              }}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0f1f3d]"
            >
              <option value="colonne">Selon la colonne « Type » du fichier</option>
              <option value="a_encaisser">
                Toutes à encaisser (envoyées à des clients)
              </option>
              <option value="a_payer">
                Toutes à payer (reçues de fournisseurs)
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={verifier}
            disabled={!texte || enCours}
            className={BOUTON_PRINCIPAL}
          >
            {enCours && !apercu ? "Vérification..." : "Vérifier le fichier"}
          </button>
        </div>
      </div>

      {apercu && !apercu.ok && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
        >
          {apercu.message}
        </p>
      )}

      {apercu && apercu.ok && (
        <div className={CARTE}>
          <div
            className={`rounded-xl p-4 ${
              apercu.aImporter > 0 ? "bg-emerald-50" : "bg-amber-50"
            }`}
          >
            <p
              className={`text-lg font-bold ${
                apercu.aImporter > 0 ? "text-emerald-800" : "text-[#0f1f3d]"
              }`}
            >
              {apercu.aImporter > 0
                ? `✓ ${apercu.aImporter} facture${pluriel(apercu.aImporter)} prête${pluriel(apercu.aImporter)} à être importée${pluriel(apercu.aImporter)}`
                : "Aucune facture à importer"}
            </p>
            {apercu.totalErreurs > 0 && (
              <p className="mt-1 text-base text-slate-700">
                {apercu.totalErreurs} ligne{pluriel(apercu.totalErreurs)} ne
                sera{apercu.totalErreurs > 1 ? "ont" : ""} pas importée
                {pluriel(apercu.totalErreurs)}.
              </p>
            )}
          </div>

          {apercu.exemples.length > 0 && (
            <div className="mt-4">
              <h2 className="text-base font-bold text-[#0f1f3d]">
                Aperçu des premières factures
              </h2>
              <ul className="mt-2 space-y-2">
                {apercu.exemples.map((e) => (
                  <li
                    key={e.ligne}
                    className="rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate text-base font-semibold text-[#0f1f3d]">
                        {e.nom}
                      </p>
                      <p className="shrink-0 text-base font-bold text-[#0f1f3d]">
                        {formatCents(e.montantCents)}
                      </p>
                    </div>
                    <p className="text-sm text-slate-600">
                      Facture {e.numero} · {TYPES[e.type] ?? e.type} · échéance{" "}
                      {formatDateFr(e.echeance)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {apercu.erreurs.length > 0 && (
            <div className="mt-4">
              <h2 className="text-base font-bold text-red-700">
                Lignes ignorées
              </h2>
              <ul className="mt-2 space-y-2">
                {apercu.erreurs.map((e) => (
                  <li
                    key={e.ligne}
                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    <strong>Ligne {e.ligne}</strong> : {e.messages.join(" ")}
                  </li>
                ))}
              </ul>
              {apercu.totalErreurs > apercu.erreurs.length && (
                <p className="mt-2 text-sm text-slate-600">
                  … et {apercu.totalErreurs - apercu.erreurs.length} autre
                  {pluriel(apercu.totalErreurs - apercu.erreurs.length)} ligne
                  {pluriel(apercu.totalErreurs - apercu.erreurs.length)}.
                </p>
              )}
            </div>
          )}

          {apercu.colonnesIgnorees.length > 0 && (
            <p className="mt-4 text-sm text-slate-600">
              Colonnes non reconnues (ignorées) :{" "}
              {apercu.colonnesIgnorees.join(", ")}.
            </p>
          )}

          <div className="mt-5 space-y-3">
            {apercu.aImporter > 0 && (
              <button
                type="button"
                onClick={importer}
                disabled={enCours}
                className={BOUTON_PRINCIPAL}
              >
                {enCours
                  ? "Import en cours..."
                  : `Importer ${apercu.aImporter} facture${pluriel(apercu.aImporter)}`}
              </button>
            )}
            <button
              type="button"
              onClick={autreFichier}
              disabled={enCours}
              className={BOUTON_SECONDAIRE}
            >
              Choisir un autre fichier
            </button>
          </div>
        </div>
      )}

      {resultat && !resultat.ok && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
        >
          {resultat.message}
        </p>
      )}

      {resultat && resultat.ok && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xl font-bold text-emerald-800">
            ✓ {resultat.message}
          </p>
          {resultat.ignorees > 0 && (
            <p className="mt-1 text-base text-slate-700">
              {resultat.ignorees} ligne{pluriel(resultat.ignorees)} ignorée
              {pluriel(resultat.ignorees)}.
            </p>
          )}
          <p className="mt-2 text-base text-slate-700">
            Pour les factures déjà en retard, la tâche du matin préparera les
            relances à valider. Aucun message n’est envoyé automatiquement.
          </p>
          <Link href="/factures" className={`${BOUTON_SECONDAIRE} mt-4`}>
            Voir mes factures
          </Link>
        </div>
      )}
    </div>
  );
}