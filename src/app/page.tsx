import { Suspense } from "react";
import Squelette from "@/app/squelette";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/money";
import {
  libelleRetard,
  todayInParis,
  type InvoiceStatus,
} from "@/lib/invoices/dates";
import { formatDateFr, libelleEcheance } from "@/lib/invoices/affichage";
import type { Direction } from "@/lib/invoices/validation";
import {
  calculerTableauDeBord,
  type BilanCategorie,
  type FactureTableau,
} from "@/lib/dashboard/calcul";
import { libelleFacturesImpayees } from "@/lib/dashboard/libelles";
import ARelancer from "./a-relancer";
import { cookies } from "next/headers";
import PageAccueil from "./accueil/page-accueil";
import Logo from "./logo";
import MontantAnime from "./montant-anime";
import { CocheAnimee, IllustrationFacture } from "./illustrations";

type Ligne = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  contacts: { name: string } | { name: string }[] | null;
};

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const BOUTON_PRINCIPAL =
  "flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

const estDirection = (v: string): v is Direction =>
  v === "a_encaisser" || v === "a_payer";
const estStatut = (v: string): v is InvoiceStatus =>
  v === "a_payer" || v === "payee";

const nbFactures = (n: number) => `${n} facture${n > 1 ? "s" : ""}`;

function Visiteur() {
  return (
    <div className={CARTE}>
      <Logo className="mb-5" />
      <h1 className="text-2xl font-bold text-[#0f1f3d]">
        Récupérez vos impayés sans relancer vous-même
      </h1>
      <p className="mt-3 text-base text-slate-600">
        Suivez vos factures et envoyez vos relances en quelques clics.
      </p>
      <div className="mt-6 space-y-3">
        <Link href="/inscription" className={BOUTON_PRINCIPAL}>
          Créer mon compte
        </Link>
        <Link href="/connexion" className={BOUTON_SECONDAIRE}>
          Me connecter
        </Link>
      </div>
    </div>
  );
}

function ProchaineEcheance({
  bilan,
  libelle,
}: {
  bilan: BilanCategorie;
  libelle: string;
}) {
  if (bilan.prochaineEcheance === null || bilan.prochaineEcheanceJours === null) {
    return null;
  }
  const quand = libelleEcheance({
    state: "a_venir",
    daysUntilDue: bilan.prochaineEcheanceJours,
  }).toLowerCase();
  return (
    <p className="mt-1 text-base text-slate-700">
      {libelle} : {formatDateFr(bilan.prochaineEcheance)} ({quand})
    </p>
  );
}

function BlocFournisseurs({ bilan }: { bilan: BilanCategorie }) {
  if (bilan.retardCount + bilan.avenirCount === 0) return null;
  return (
    <section className={CARTE}>
      <h2 className="text-xl font-bold text-[#0f1f3d]">
        À payer à mes fournisseurs
      </h2>
      {bilan.retardCount > 0 && (
        <p className="mt-2 text-base font-semibold text-red-700">
          {libelleFacturesImpayees(bilan.retardCount)} en retard :{" "}
          {formatCents(bilan.retardTotalCents)}
        </p>
      )}
      {bilan.avenirCount > 0 && (
        <p className="mt-2 text-base text-[#0f1f3d]">
          À venir : <strong>{formatCents(bilan.avenirTotalCents)}</strong> (
          {nbFactures(bilan.avenirCount)})
        </p>
      )}
      <ProchaineEcheance bilan={bilan} libelle="Prochaine échéance" />
    </section>
  );
}

function Actions({ avecListe }: { avecListe: boolean }) {
  return (
    <div className="space-y-3">
      <Link href="/factures/nouvelle" className={BOUTON_PRINCIPAL}>
        Ajouter une facture
      </Link>
      {avecListe && (
        <Link href="/factures" className={BOUTON_SECONDAIRE}>
          Voir toutes mes factures
        </Link>
      )}
      <form action="/auth/deconnexion" method="post">
        <button type="submit" className={BOUTON_SECONDAIRE}>
          Me déconnecter
        </button>
      </form>
    </div>
  );
}

async function Contenu() {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return <Visiteur />;

  const { data: entreprise } = await supabase
    .from("companies")
    .select("name")
    .eq("owner_id", user.id)
    .maybeSingle();
  const nomEntreprise = entreprise?.name ?? "votre entreprise";

  const { data, error } = await supabase
    .from("invoices")
    .select("id, direction, number, amount_cents, due_date, status, contacts(name)");

  if (error) {
    console.error("Erreur chargement tableau de bord :", error.code);
    return (
      <p
        role="alert"
        className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
      >
        Impossible de charger vos factures. Réessayez dans un instant.
      </p>
    );
  }

  const lignes = (data ?? []) as unknown as Ligne[];
  const factures: FactureTableau[] = [];
  const infos = new Map<string, { nom: string; numero: string }>();

  for (const l of lignes) {
    if (!estDirection(l.direction) || !estStatut(l.status)) continue;
    const contact = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
    infos.set(l.id, { nom: contact?.name ?? "Contact inconnu", numero: l.number });
    factures.push({
      id: l.id,
      direction: l.direction,
      status: l.status,
      amountCents: l.amount_cents,
      dueDate: l.due_date,
    });
  }

  const tableau = calculerTableauDeBord(factures, todayInParis());
  const ae = tableau.aEncaisser;

  const entete = (
    <div>
      <p className="text-base text-slate-600">Bonjour</p>
      <h1 className="text-2xl font-bold text-[#0f1f3d]">{nomEntreprise}</h1>
    </div>
  );

  // ÉTAT 1 : aucune facture
  if (tableau.etat === "vide") {
    return (
      <>
        {entete}
        <div className={`${CARTE} text-center`}>
          <IllustrationFacture />
          <p className="text-xl font-bold text-[#0f1f3d]">
            Bienvenue ! Commençons.
          </p>
          <p className="mt-2 text-base text-slate-600">
            Ajoutez une facture pour suivre ce qu’on vous doit.
          </p>
          <Link href="/factures/nouvelle" className={`${BOUTON_PRINCIPAL} mt-5`}>
            Ajouter ma première facture
          </Link>
        </div>
        <form action="/auth/deconnexion" method="post">
          <button type="submit" className={BOUTON_SECONDAIRE}>
            Me déconnecter
          </button>
        </form>
      </>
    );
  }

  // ÉTAT 3 : factures à encaisser en retard
  if (tableau.etat === "en_retard") {
    const visibles = ae.retards.slice(0, 5);
    const reste = ae.retards.length - visibles.length;
    return (
      <>
        {entete}
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <p className="text-lg font-bold text-red-700">
            {libelleFacturesImpayees(ae.retardCount)} en retard
          </p>
          <p className="mt-1 text-3xl font-bold text-red-700">
            <MontantAnime cents={ae.retardTotalCents} />
          </p>
          <p className="text-base text-red-700">à encaisser en retard</p>
          {ae.avenirCount > 0 && (
            <p className="mt-3 text-sm text-slate-700">
              Et {formatCents(ae.avenirTotalCents)} à venir.
            </p>
          )}
        </div>

        <ARelancer />

        <section className={CARTE}>
          <h2 className="text-xl font-bold text-[#0f1f3d]">
            Factures en retard
          </h2>
          <ul className="mt-3 space-y-3">
            {visibles.map((r) => {
              const info = infos.get(r.id);
              return (
                <li
                  key={r.id}
                  className="rounded-xl border border-red-200 bg-red-50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-[#0f1f3d]">
                        {info?.nom ?? "Contact inconnu"}
                      </p>
                      <p className="text-sm text-slate-600">
                        Facture {info?.numero ?? ""}
                      </p>
                    </div>
                    <p className="shrink-0 text-base font-bold text-[#0f1f3d]">
                      {formatCents(r.amountCents)}
                    </p>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-red-700">
                    {libelleRetard(r.daysLate)}
                  </p>
                </li>
              );
            })}
          </ul>
          {reste > 0 && (
            <p className="mt-3 text-sm text-slate-600">
              … et {nbFactures(reste)} de plus dans « Voir toutes mes factures ».
            </p>
          )}
        </section>

        <BlocFournisseurs bilan={tableau.aPayer} />
        <Actions avecListe />
      </>
    );
  }

  // ÉTAT 2 : tout est à jour
  return (
    <>
      {entete}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <div className="flex items-center gap-3">
          <CocheAnimee />
          <p className="text-2xl font-bold text-emerald-800">Tout est à jour</p>
        </div>
        {ae.avenirCount > 0 ? (
          <>
            <p className="mt-2 text-base text-[#0f1f3d]">
              À encaisser prochainement :{" "}
              <strong><MontantAnime cents={ae.avenirTotalCents} /></strong> (
              {nbFactures(ae.avenirCount)})
            </p>
            <ProchaineEcheance bilan={ae} libelle="Prochaine échéance" />
          </>
        ) : (
          <p className="mt-2 text-base text-slate-700">
            Aucune somme à encaisser en attente.
          </p>
        )}
      </div>

      <ARelancer />

      <BlocFournisseurs bilan={tableau.aPayer} />
      <Actions avecListe />
    </>
  );
}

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
    <main className="min-h-screen bg-slate-50 px-4 py-6">
      <div className="mx-auto w-full max-w-xl space-y-5">
        <Contenu />
      </div>
    </main>
  );
}

export default function Accueil() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 px-4 py-6">
          <div className="mx-auto w-full max-w-xl">
            <Squelette />
          </div>
        </main>
      }
    >
      <Racine />
    </Suspense>
  );
}