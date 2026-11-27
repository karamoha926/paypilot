import { Suspense } from "react";
import Squelette from "@/app/squelette";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PALIERS_CLIENT, rendreEmail } from "@/lib/reminders/modeles";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import { modeleEffectif, type LigneModele } from "@/lib/reminders/personnalisation";
import FormulairePalier from "./formulaire-palier";

const DECLENCHEURS = {
  j_moins_3: "Envoyé dans les 3 jours qui précèdent l’échéance",
  j_plus_3: "À partir de 3 jours de retard",
  j_plus_15: "À partir de 15 jours de retard",
  j_plus_30: "À partir de 30 jours de retard",
} as const;

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";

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
    .select("name")
    .eq("owner_id", auth.user.id)
    .maybeSingle();

  const { data, error } = await supabase
    .from("email_templates")
    .select("step, subject, body, enabled");

  if (error) {
    console.error("Erreur de chargement des modèles :", error.code);
    return (
      <p
        role="alert"
        className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
      >
        Impossible de charger vos réglages. Réessayez dans un instant.
      </p>
    );
  }

  const lignes = (data ?? []) as LigneModele[];

  return (
    <div className="space-y-5">
      <div className={CARTE}>
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Messages de relance
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Personnalisez le texte de chaque message et choisissez ceux que la
          tâche du matin doit préparer. Les variables{" "}
          <strong>{"{client}"}</strong>, <strong>{"{montant}"}</strong>,{" "}
          <strong>{"{numero}"}</strong>, <strong>{"{echeance}"}</strong> et{" "}
          <strong>{"{entreprise}"}</strong> sont remplacées par les vraies
          données de chaque facture.
        </p>
        <p className="mt-3 text-sm text-slate-600">
          Les délais (3, 15 et 30 jours) ne sont pas modifiables pour
          l’instant. Un message désactivé n’est plus préparé automatiquement,
          mais vous pouvez toujours l’envoyer à la main.
        </p>
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-slate-700">
          Vous êtes responsable du contenu de vos messages. Évitez toute menace
          ou mention de pénalités si vous n’êtes pas certain de la règle qui
          s’applique à votre situation.
        </p>
      </div>

      {PALIERS_CLIENT.map((palier) => {
        const effectif = modeleEffectif(palier, lignes);
        const exemple = rendreEmail(effectif.modele, {
          client: "Dupont SARL",
          montantCents: 125050,
          numero: "F-2026-001",
          dueDate: "2026-10-15",
          entreprise: entreprise?.name ?? "Mon entreprise",
        });
        return (
          <FormulairePalier
            key={palier}
            step={palier}
            titre={LIBELLES_PALIERS[palier]}
            declencheur={DECLENCHEURS[palier]}
            initial={{
              subject: effectif.modele.subject,
              body: effectif.modele.body,
              enabled: effectif.actif,
            }}
            personnalise={effectif.personnalise}
            exempleSujet={exemple.subject}
            exempleTexte={exemple.text}
          />
        );
      })}

      <Link
        href="/parametres/matin"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Que fait Paypilot chaque matin ?
      </Link>
      <Link
        href="/parametres/compte"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Mon compte et mes données
      </Link>
      <Link
        href="/factures"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Retour à mes factures
      </Link>
    </div>
  );
}

export default function PageReglageRelances() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <Suspense
          fallback={
            <Squelette />
          }
        >
          <Contenu />
        </Suspense>
      </div>
    </main>
  );
}