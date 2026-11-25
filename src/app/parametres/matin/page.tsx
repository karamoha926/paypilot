import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { lireConfigEnvoi } from "@/lib/email/envoi";
import {
  decrirePaliers,
  resumerExecution,
  type ExecutionBrute,
} from "@/lib/daily/explication";

type LigneExecution = {
  run_date: string;
  status: string;
  prepared_count: number;
  cancelled_count: number;
  manual_count: number;
  supplier_count: number;
  recap_status: string;
  started_at: string;
  finished_at: string | null;
};

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

const COULEURS_TON = {
  ok: "text-emerald-700",
  alerte: "text-red-700",
  attente: "text-amber-700",
} as const;

async function Contenu() {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    redirect("/connexion");
  }

  const { data: modeles } = await supabase
    .from("email_templates")
    .select("step, enabled");
  const paliers = decrirePaliers(
    (modeles ?? []) as { step: string; enabled: boolean }[]
  );

  // La protection RLS ne laisse voir que les vérifications de l'entreprise connectée.
  const { data: lignes, error } = await supabase
    .from("daily_runs")
    .select(
      "run_date, status, prepared_count, cancelled_count, manual_count, supplier_count, recap_status, started_at, finished_at"
    )
    .order("run_date", { ascending: false })
    .limit(5);

  if (error) {
    console.error("Erreur de chargement des vérifications :", error.code);
  }

  const executions = ((lignes ?? []) as LigneExecution[]).map((l) => {
    const brute: ExecutionBrute = {
      runDate: l.run_date,
      status: l.status,
      preparedCount: l.prepared_count,
      cancelledCount: l.cancelled_count,
      manualCount: l.manual_count,
      supplierCount: l.supplier_count,
      recapStatus: l.recap_status,
      startedAt: l.started_at,
      finishedAt: l.finished_at,
    };
    return resumerExecution(brute);
  });

  const modeTest = lireConfigEnvoi().mode === "test";

  return (
    <div className="space-y-5">
      <div className={CARTE}>
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Que fait Paypilot chaque matin ?
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Chaque matin, entre 7 h et 9 h (heure de Paris), Paypilot passe en
          revue vos factures non payées et prépare ce qui doit l’être.{" "}
          <strong className="text-[#0f1f3d]">
            Il n’envoie jamais un message à vos clients sans votre confirmation.
          </strong>
        </p>
      </div>

      {modeTest && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <p className="text-base text-[#0f1f3d]">
            <strong>Mode test activé :</strong> les messages sont envoyés
            uniquement à votre adresse de test. Aucun client ne reçoit rien.
          </p>
        </div>
      )}

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">Étape par étape</h2>
        <ol className="mt-3 list-decimal space-y-3 pl-5 text-base text-slate-700">
          <li>
            Il regarde vos factures non payées, avec la date du jour à Paris.
          </li>
          <li>
            Pour chaque facture à encaisser, il repère le message qui
            correspond à sa situation (voir la liste plus bas).
          </li>
          <li>
            Il prépare ce message « à valider » : vous le retrouvez dans « À
            relancer aujourd’hui » sur l’accueil, et c’est vous qui décidez de
            l’envoyer ou non.
          </li>
          <li>
            Il annule les messages préparés qui n’ont plus de sens, par exemple
            parce que la facture a été payée entre-temps.
          </li>
          <li>
            Pour vos factures fournisseurs, il vous prévient 3 jours avant
            l’échéance et le jour même, mais n’écrit jamais à vos fournisseurs.
          </li>
          <li>
            Après 45 jours de retard, il arrête les relances automatiques et
            vous signale la facture, pour que vous contactiez le client vous-même.
          </li>
          <li>
            S’il y a du nouveau, il vous envoie un récapitulatif par email.
            S’il n’y a rien, il ne vous écrit pas.
          </li>
        </ol>
      </section>

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">
          Vos messages de relance
        </h2>
        <ul className="mt-3 space-y-3">
          {paliers.map((p) => (
            <li
              key={p.palier}
              className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-4"
            >
              <div className="min-w-0">
                <p className="text-base font-semibold text-[#0f1f3d]">
                  {p.libelle}
                </p>
                <p className="text-sm text-slate-600">{p.declencheur}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${
                  p.actif
                    ? "bg-emerald-50 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {p.actif ? "Activé" : "Désactivé"}
              </span>
            </li>
          ))}
        </ul>
        <Link href="/parametres/relances" className={`${BOUTON_SECONDAIRE} mt-4`}>
          Régler mes messages
        </Link>
      </section>

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">
          Ce qu’il ne fait jamais
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-slate-700">
          <li>Envoyer un message à vos clients sans votre confirmation.</li>
          <li>Calculer des pénalités de retard ou des indemnités.</li>
          <li>Modifier ou supprimer vos factures.</li>
          <li>
            Utiliser une intelligence artificielle : les messages sont des
            textes fixes, les vôtres si vous les avez personnalisés.
          </li>
          <li>
            Ajouter une menace juridique dans les messages proposés par défaut.
          </li>
        </ul>
      </section>

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">
          Vos dernières vérifications
        </h2>
        {error ? (
          <p className="mt-3 text-base text-slate-600">
            La liste n’est pas disponible pour le moment.
          </p>
        ) : executions.length === 0 ? (
          <p className="mt-3 text-base text-slate-600">
            Aucune vérification n’a encore eu lieu pour votre compte. La
            première aura lieu lors de la prochaine exécution du matin.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {executions.map((e, index) => (
              <li
                key={e.cle}
                className="rounded-xl border border-slate-200 p-4"
              >
                {index === 0 && (
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Dernière vérification
                  </p>
                )}
                <div className="flex items-center justify-between gap-3">
                  <p className="text-base font-semibold text-[#0f1f3d]">
                    {e.quand}
                  </p>
                  <p className={`text-sm font-semibold ${COULEURS_TON[e.ton]}`}>
                    {e.statut}
                  </p>
                </div>
                <ul className="mt-2 space-y-1 text-sm text-slate-700">
                  {e.lignes.map((ligne) => (
                    <li key={ligne}>{ligne}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={CARTE}>
        <h2 className="text-xl font-bold text-[#0f1f3d]">
          Et si je ne vois rien ?
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-base text-slate-700">
          <li>
            Une facture ni proche de son échéance (moins de 3 jours) ni en
            retard d’au moins 3 jours ne déclenche aucun message.
          </li>
          <li>Un message désactivé n’est pas préparé.</li>
          <li>
            La vérification a lieu une fois par jour : une facture ajoutée
            aujourd’hui sera prise en compte demain matin.
          </li>
          <li>
            Vous pouvez toujours envoyer une relance à la main depuis la liste
            de vos factures, avec le bouton « Envoyer la relance ».
          </li>
        </ul>
      </section>

      <Link href="/" className={BOUTON_SECONDAIRE}>
        Retour à l’accueil
      </Link>
    </div>
  );
}

export default function PageMatin() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <Suspense
          fallback={
            <p className="text-center text-base text-slate-600">Chargement...</p>
          }
        >
          <Contenu />
        </Suspense>
      </div>
    </main>
  );
}