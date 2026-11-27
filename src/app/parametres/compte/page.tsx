import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import Squelette from "@/app/squelette";
import { createClient } from "@/lib/supabase/server";
import { formaterQuand } from "@/lib/invoices/historique";
import SuppressionCompte from "./suppression-compte";

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

async function Contenu() {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    redirect("/connexion");
  }

  const { data: entreprise } = await supabase
    .from("companies")
    .select("name, terms_accepted_at, terms_version")
    .eq("owner_id", auth.user.id)
    .maybeSingle();

  const acceptation = entreprise?.terms_accepted_at
    ? formaterQuand({
        instant: Date.parse(entreprise.terms_accepted_at as string),
        avecHeure: true,
      })
    : null;

  return (
    <div className="space-y-5">
      <div className={CARTE}>
        <h1 className="text-2xl font-bold text-[#0f1f3d]">Mon compte</h1>
        <dl className="mt-4 space-y-3 text-base">
          <div>
            <dt className="text-sm text-slate-500">Adresse email</dt>
            <dd className="font-semibold text-[#0f1f3d]">{auth.user.email}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Entreprise</dt>
            <dd className="font-semibold text-[#0f1f3d]">
              {entreprise?.name ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Conditions d’utilisation</dt>
            <dd className="text-slate-700">
              {acceptation
                ? `Acceptées le ${acceptation} (version du ${entreprise?.terms_version ?? "?"})`
                : "Aucune acceptation enregistrée pour ce compte."}
            </dd>
          </div>
        </dl>
        <form action="/auth/deconnexion" method="post" className="mt-5">
          <button type="submit" className={BOUTON_SECONDAIRE}>
            Me déconnecter
          </button>
        </form>
      </div>

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">Mes données</h2>
        <p className="mt-2 text-base text-slate-600">
          Téléchargez une copie de vos données dans un fichier lisible : votre
          entreprise, vos clients et fournisseurs, vos factures, vos relances,
          vos messages personnalisés et l’historique des vérifications. Les
          montants y sont en centimes.
        </p>
        <a href="/api/export" download className={`${BOUTON_SECONDAIRE} mt-4`}>
          Télécharger mes données (JSON)
        </a>
      </section>

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">
          Informations légales
        </h2>
        <ul className="mt-3 space-y-1 text-base">
          <li>
            <Link href="/conditions" className="font-semibold text-emerald-700 underline">
              Conditions d’utilisation
            </Link>
          </li>
          <li>
            <Link href="/confidentialite" className="font-semibold text-emerald-700 underline">
              Politique de confidentialité
            </Link>
          </li>
          <li>
            <Link href="/mentions-legales" className="font-semibold text-emerald-700 underline">
              Mentions légales
            </Link>
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <h2 className="text-xl font-bold text-red-700">Supprimer mon compte</h2>
        <p className="mt-2 text-base text-slate-700">
          Cette action efface <strong>définitivement</strong> votre compte, vos
          factures, vos clients et fournisseurs, vos relances et vos réglages.
          Elle ne peut pas être annulée : pensez à télécharger vos données
          avant. Certains prestataires peuvent conserver des journaux
          techniques pendant leur propre durée de conservation.
        </p>
        <div className="mt-4">
          <SuppressionCompte />
        </div>
      </section>

      <Link href="/parametres/relances" className={BOUTON_SECONDAIRE}>
        Retour aux réglages
      </Link>
    </div>
  );
}

export default function PageCompte() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <Suspense fallback={<Squelette />}>
          <Contenu />
        </Suspense>
      </div>
    </main>
  );
}