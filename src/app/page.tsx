import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { lirePrenom } from "@/lib/dashboard/situation";
import PageAccueil from "./accueil/page-accueil";
import TableauDeBord from "./tableau-de-bord/tableau-de-bord";
import { SqueletteTableau } from "./tableau-de-bord/composants";

/** Visiteur : la page d'accueil publique. Connecté : le tableau de bord. */
async function Racine() {
  // Page propre à chaque visiteur : calculée à chaque visite, jamais préparée à l’avance.
  await connection();

  // Sans cookie de session, inutile d'interroger la base : la page d'accueil s'affiche tout de suite.
  const jar = await cookies();
  const aUneSession = jar.getAll().some((c) => c.name.includes("-auth-token"));
  if (!aUneSession) return <PageAccueil />;

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return <PageAccueil />;

  return (
    <main className="min-h-screen bg-canvas px-4 py-6">
      <div className="mx-auto w-full max-w-6xl space-y-5">
        <Suspense fallback={<SqueletteTableau />}>
          <TableauDeBord
            userId={data.user.id}
            prenom={lirePrenom(data.user.user_metadata)}
          />
        </Suspense>
      </div>
    </main>
  );
}

export default function Accueil() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-canvas px-4 py-6">
          <div className="mx-auto w-full max-w-6xl">
            <SqueletteTableau />
          </div>
        </main>
      }
    >
      <Racine />
    </Suspense>
  );
}