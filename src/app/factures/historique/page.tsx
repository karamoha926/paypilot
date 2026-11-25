import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/money";
import { estUuid } from "@/lib/uuid";
import { formatDateFr } from "@/lib/invoices/affichage";
import {
  construireHistorique,
  formaterQuand,
  type RelanceHistorique,
  type TypeEvenement,
} from "@/lib/invoices/historique";

type Contact = { name: string; email: string | null };
type Ligne = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  created_at: string;
  paid_at: string | null;
  contacts: Contact | Contact[] | null;
};
type LigneRelance = {
  id: string;
  step: string;
  status: string;
  created_at: string;
  sent_at: string | null;
  to_email: string | null;
  is_test: boolean;
  error_message: string | null;
};
type Params = Promise<{ facture?: string }>;

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

const COULEURS_POINTS: Record<TypeEvenement, string> = {
  creation: "bg-slate-400",
  echeance: "bg-slate-600",
  paiement: "bg-emerald-600",
  envoyee: "bg-emerald-600",
  echec: "bg-red-600",
  attente: "bg-amber-500",
  annulee: "bg-slate-400",
  en_cours: "bg-amber-500",
  reprise: "bg-amber-500",
};

function Message({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">{titre}</h1>
      <p className="mt-3 text-base text-slate-600">{texte}</p>
      <Link href="/factures" className={`${BOUTON_SECONDAIRE} mt-6`}>
        Retour à mes factures
      </Link>
    </div>
  );
}

async function Contenu({ searchParams }: { searchParams: Params }) {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();
  const { facture: idBrut } = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    redirect("/connexion");
  }

  if (!estUuid(idBrut)) {
    return (
      <Message
        titre="Facture introuvable"
        texte="Cette facture n'existe pas ou ne vous appartient pas."
      />
    );
  }

  // La protection RLS limite ces lectures aux données de l'entreprise connectée.
  const { data } = await supabase
    .from("invoices")
    .select(
      "id, direction, number, amount_cents, due_date, status, created_at, paid_at, contacts(name, email)"
    )
    .eq("id", idBrut)
    .maybeSingle();

  const ligne = data as unknown as Ligne | null;
  if (!ligne) {
    return (
      <Message
        titre="Facture introuvable"
        texte="Cette facture n'existe pas ou ne vous appartient pas."
      />
    );
  }

  const { data: lignesRelances, error } = await supabase
    .from("reminders")
    .select("id, step, status, created_at, sent_at, to_email, is_test, error_message")
    .eq("invoice_id", ligne.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur chargement de l'historique :", error.code);
    return (
      <Message
        titre="Historique indisponible"
        texte="Impossible de charger l'historique. Réessayez dans un instant."
      />
    );
  }

  const relances: RelanceHistorique[] = (
    (lignesRelances ?? []) as unknown as LigneRelance[]
  ).map((r) => ({
    id: r.id,
    step: r.step,
    status: r.status,
    createdAt: r.created_at,
    sentAt: r.sent_at,
    toEmail: r.to_email,
    isTest: r.is_test,
    errorMessage: r.error_message,
  }));

  const evenements = construireHistorique(
    {
      createdAt: ligne.created_at,
      dueDate: ligne.due_date,
      status: ligne.status,
      paidAt: ligne.paid_at,
    },
    relances
  );

  const contact = Array.isArray(ligne.contacts) ? ligne.contacts[0] : ligne.contacts;
  const payee = ligne.status === "payee";

  return (
    <div className="space-y-5">
      <div className={CARTE}>
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Historique de la facture
        </h1>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-[#0f1f3d]">
              {contact?.name ?? "Contact inconnu"}
            </p>
            <p className="text-sm text-slate-600">
              Facture {ligne.number} ·{" "}
              {ligne.direction === "a_encaisser"
                ? "À encaisser"
                : "À payer à un fournisseur"}
            </p>
          </div>
          <p className="shrink-0 text-lg font-bold text-[#0f1f3d]">
            {formatCents(ligne.amount_cents)}
          </p>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Échéance : {formatDateFr(ligne.due_date)} ·{" "}
          <span
            className={payee ? "font-semibold text-emerald-700" : "font-semibold"}
          >
            {payee ? "Payée" : "À payer"}
          </span>
        </p>
      </div>

      <section className={CARTE}>
        <h2 className="text-lg font-bold text-[#0f1f3d]">Chronologie</h2>
        <ol className="ml-2 mt-4 border-l-2 border-slate-200">
          {evenements.map((e) => (
            <li key={e.cle} className="relative pb-5 pl-5 last:pb-0">
              <span
                aria-hidden="true"
                className={`absolute -left-[7px] top-1.5 h-3 w-3 rounded-full ${COULEURS_POINTS[e.type]}`}
              />
              <p className="text-sm text-slate-500">{formaterQuand(e)}</p>
              <p className="text-base font-semibold text-[#0f1f3d]">{e.titre}</p>
              {e.detail && (
                <p
                  className={`text-sm ${
                    e.type === "echec" ? "text-red-700" : "text-slate-600"
                  }`}
                >
                  {e.detail}
                </p>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-slate-500">
          Cette chronologie montre l’ajout de la facture, ses messages et son
          paiement. Les modifications de montant ou de date n’y figurent pas.
        </p>
      </section>

      {!payee && (
        <div className="space-y-3">
          {ligne.direction === "a_encaisser" && (
            <Link
              href={`/factures/relance?facture=${ligne.id}`}
              className={BOUTON_SECONDAIRE}
            >
              Envoyer une relance
            </Link>
          )}
          <Link
            href={`/factures/modifier?facture=${ligne.id}`}
            className={BOUTON_SECONDAIRE}
          >
            Modifier la facture
          </Link>
        </div>
      )}

      <Link href={payee ? "/factures/payees" : "/factures"} className={BOUTON_SECONDAIRE}>
        Retour à la liste
      </Link>
    </div>
  );
}

export default function PageHistorique({ searchParams }: { searchParams: Params }) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <Suspense
          fallback={
            <p className="text-center text-base text-slate-600">Chargement...</p>
          }
        >
          <Contenu searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}