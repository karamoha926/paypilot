import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/money";
import { getInvoiceTiming, todayInParis } from "@/lib/invoices/dates";
import { formatDateFr, libelleEcheance } from "@/lib/invoices/affichage";
import BoutonPayee from "./bouton-payee";

type LigneFacture = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  contacts: { name: string } | { name: string }[] | null;
};

type Facture = {
  id: string;
  direction: string;
  nom: string;
  numero: string;
  montantCents: number;
  echeance: string;
  enRetard: boolean;
  libelle: string;
};

function CarteFacture({ f }: { f: Facture }) {
  return (
    <li
      className={`rounded-xl border p-4 ${
        f.enRetard ? "border-red-200 bg-red-50" : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-[#0f1f3d]">
            {f.nom}
          </p>
          <p className="text-sm text-slate-600">Facture {f.numero}</p>
        </div>
        <p className="shrink-0 text-base font-bold text-[#0f1f3d]">
          {formatCents(f.montantCents)}
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span
          className={
            f.enRetard ? "font-semibold text-red-700" : "text-slate-600"
          }
        >
          {f.libelle}
        </span>
        <span className="text-slate-500">
          Échéance : {formatDateFr(f.echeance)}
        </span>
      </div>
      {f.direction === "a_encaisser" && (
        <Link
          href={`/factures/relance?facture=${f.id}`}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
        >
          Envoyer la relance
        </Link>
      )}
      <Link
        href={`/factures/modifier?facture=${f.id}`}
        className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Modifier
      </Link>
      <Link
        href={`/factures/historique?facture=${f.id}`}
        className="mt-1 flex h-12 w-full items-center justify-center text-base font-semibold text-emerald-700 underline"
      >
        Voir l’historique
      </Link>
      <BoutonPayee
        invoiceId={f.id}
        description={`la facture ${f.numero} de ${f.nom}`}
      />
    </li>
  );
}

function Section({
  titre,
  libelleTotal,
  messageVide,
  factures,
}: {
  titre: string;
  libelleTotal: string;
  messageVide: string;
  factures: Facture[];
}) {
  const total = factures.reduce((somme, f) => somme + f.montantCents, 0);
  const enRetard = factures.filter((f) => f.enRetard).length;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold text-[#0f1f3d]">{titre}</h2>

      {factures.length === 0 ? (
        <p className="mt-3 text-base text-slate-600">{messageVide}</p>
      ) : (
        <>
          <p className="mt-2 text-base text-[#0f1f3d]">
            {libelleTotal} :{" "}
            <strong className="text-lg">{formatCents(total)}</strong>
          </p>
          {enRetard > 0 && (
            <p className="text-sm font-semibold text-red-700">
              dont {enRetard} en retard
            </p>
          )}
          <ul className="mt-4 space-y-3">
            {factures.map((f) => (
              <CarteFacture key={f.id} f={f} />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

async function Contenu() {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    redirect("/connexion");
  }

  const { data, error } = await supabase
    .from("invoices")
    .select(
      "id, direction, number, amount_cents, due_date, status, contacts(name)"
    )
    .eq("status", "a_payer")
    .order("due_date", { ascending: true });

  if (error) {
    console.error("Erreur chargement factures :", error.code);
    return (
      <p
        role="alert"
        className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
      >
        Impossible de charger vos factures. Réessayez dans un instant.
      </p>
    );
  }

  const aujourdhui = todayInParis();
  const lignes = (data ?? []) as unknown as LigneFacture[];

  const factures: Facture[] = lignes.map((l) => {
    const contact = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
    const timing = getInvoiceTiming(
      { status: "a_payer", dueDate: l.due_date },
      aujourdhui
    );
    return {
      id: l.id,
      direction: l.direction,
      nom: contact?.name ?? "Contact inconnu",
      numero: l.number,
      montantCents: l.amount_cents,
      echeance: l.due_date,
      enRetard: timing.state === "en_retard",
      libelle: libelleEcheance(timing),
    };
  });

  const aEncaisser = factures.filter((f) => f.direction === "a_encaisser");
  const aPayer = factures.filter((f) => f.direction === "a_payer");

  if (factures.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Aucune facture pour le moment
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Ajoutez votre première facture pour commencer le suivi.
        </p>
        <Link
          href="/factures/nouvelle"
          className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
        >
          Ajouter ma première facture
        </Link>
        <Link
          href="/factures/payees"
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
        >
          Voir les factures payées
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">Mes factures</h1>

      <Link
        href="/factures/nouvelle"
        className="flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
      >
        Ajouter une facture
      </Link>

      <Section
        titre="À encaisser"
        libelleTotal="Reste à encaisser"
        messageVide="Aucune facture à encaisser."
        factures={aEncaisser}
      />

      <Section
        titre="À payer à mes fournisseurs"
        libelleTotal="Reste à payer"
        messageVide="Aucune facture à payer."
        factures={aPayer}
      />

      <Link
        href="/factures/payees"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Voir les factures payées
      </Link>
      <Link
        href="/factures/import"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Importer des factures (fichier CSV)
      </Link>
      <Link
        href="/parametres/relances"
        className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
      >
        Régler mes messages de relance
      </Link>
      <p className="text-center text-base">
        <Link href="/" className="font-semibold text-emerald-700 underline">
          Retour à l’accueil
        </Link>
      </p>
    </div>
  );
}

export default function PageFactures() {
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