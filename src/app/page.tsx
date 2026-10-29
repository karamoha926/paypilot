import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

async function Contenu() {
  // Cette partie dépend de l'utilisateur connecté : elle est calculée
  // à chaque visite et jamais préfabriquée à l'avance.
  await connection();

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;

  if (!user) {
    return (
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Récupérez vos impayés sans relancer vous-même
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Suivez vos factures et envoyez vos relances en quelques clics.
        </p>
        <div className="mt-6 space-y-3">
          <Link
            href="/inscription"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
          >
            Créer mon compte
          </Link>
          <Link
            href="/connexion"
            className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
          >
            Me connecter
          </Link>
        </div>
      </div>
    );
  }

  const entreprise =
    typeof user.user_metadata?.company_name === "string"
      ? user.user_metadata.company_name
      : "votre entreprise";

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">Bonjour</h1>
      <p className="mt-2 text-lg font-semibold text-[#0f1f3d]">{entreprise}</p>
      <p className="mt-1 text-base text-slate-600">
        Connecté avec {user.email}
      </p>
      <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-base text-emerald-800">
        Votre compte fonctionne. Le tableau de bord arrive bientôt.
      </p>
      <form action="/auth/deconnexion" method="post" className="mt-6">
        <button
          type="submit"
          className="h-12 w-full rounded-xl border border-slate-300 text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
        >
          Me déconnecter
        </button>
      </form>
    </div>
  );
}

export default function Accueil() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <Suspense
        fallback={<p className="text-base text-slate-600">Chargement...</p>}
      >
        <Contenu />
      </Suspense>
    </main>
  );
}