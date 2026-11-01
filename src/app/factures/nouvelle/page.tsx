import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FormulaireFacture from "./formulaire";

async function Protege() {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/connexion");
  }

  return <FormulaireFacture />;
}

export default function NouvelleFacturePage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <Suspense
        fallback={<p className="text-center text-base text-slate-600">Chargement...</p>}
      >
        <Protege />
      </Suspense>
    </main>
  );
}