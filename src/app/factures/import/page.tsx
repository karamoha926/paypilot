import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ImportClient from "./import-client";

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";

function Aide() {
  return (
    <section className={CARTE}>
      <h2 className="text-lg font-bold text-[#0f1f3d]">
        Comment préparer votre fichier
      </h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-base text-slate-700">
        <li>
          Dans Excel : <strong>Fichier</strong>, puis{" "}
          <strong>Enregistrer sous</strong>, puis{" "}
          <strong>CSV UTF-8</strong> (ou « CSV séparateur point-virgule »).
        </li>
        <li>La première ligne doit contenir les titres des colonnes.</li>
        <li>
          Colonnes obligatoires : <strong>Client</strong> (ou Fournisseur, Nom),{" "}
          <strong>Numéro</strong>, <strong>Montant</strong> (TTC) et{" "}
          <strong>Échéance</strong>.
        </li>
        <li>
          Colonnes facultatives : <strong>Email</strong>,{" "}
          <strong>Date d’émission</strong> et <strong>Type</strong> (« à
          encaisser » ou « à payer »).
        </li>
        <li>
          Dates au format 15/11/2026, montants comme 1250,50. Maximum 500
          lignes et 700 Ko.
        </li>
        <li>
          Toutes les factures importées sont « à payer » : retirez celles qui
          sont déjà réglées.
        </li>
      </ol>
      <a
        href="/exemple-import-factures.csv"
        download
        className="mt-4 flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Télécharger un fichier d’exemple
      </a>
    </section>
  );
}

async function Protege() {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/connexion");
  }

  return (
    <div className="space-y-5">
      <ImportClient />
      <Aide />
      <Link
        href="/factures"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Retour à mes factures
      </Link>
    </div>
  );
}

export default function PageImport() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <Suspense
          fallback={
            <p className="text-center text-base text-slate-600">Chargement...</p>
          }
        >
          <Protege />
        </Suspense>
      </div>
    </main>
  );
}