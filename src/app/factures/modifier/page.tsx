import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { estUuid } from "@/lib/uuid";
import { formatCentsPourSaisie } from "@/lib/invoices/saisie";
import FormulaireModification from "./formulaire-modification";
import BoutonSupprimer from "./bouton-supprimer";

type Contact = { name: string; email: string | null };
type Ligne = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  issue_date: string | null;
  status: string;
  contacts: Contact | Contact[] | null;
};
type Params = Promise<{ facture?: string }>;

const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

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

  const { data } = await supabase
    .from("invoices")
    .select(
      "id, direction, number, amount_cents, due_date, issue_date, status, contacts(name, email)"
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

  if (ligne.status !== "a_payer") {
    return (
      <Message
        titre="Facture déjà payée"
        texte="Une facture payée ne peut plus être modifiée."
      />
    );
  }

  const contact = Array.isArray(ligne.contacts) ? ligne.contacts[0] : ligne.contacts;
  const typeLibelle =
    ligne.direction === "a_encaisser"
      ? "à encaisser (facture envoyée à un client)"
      : "à payer (facture reçue d’un fournisseur)";

  const initial: Record<string, string> = {
    contactName: contact?.name ?? "",
    contactEmail: contact?.email ?? "",
    number: ligne.number,
    amount: formatCentsPourSaisie(ligne.amount_cents),
    dueDate: ligne.due_date,
    issueDate: ligne.issue_date ?? "",
  };

  return (
    <div className="space-y-5">
      <FormulaireModification
        invoiceId={ligne.id}
        typeLibelle={typeLibelle}
        initial={initial}
      />
      <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#0f1f3d]">
          Supprimer cette facture
        </h2>
        <p className="mb-4 mt-1 text-sm text-slate-600">
          Possible uniquement si aucun message n’a été envoyé pour elle.
        </p>
        <BoutonSupprimer
          invoiceId={ligne.id}
          description={`la facture ${ligne.number}`}
        />
      </div>
    </div>
  );
}

export default function PageModifier({ searchParams }: { searchParams: Params }) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <Suspense
        fallback={
          <p className="text-center text-base text-slate-600">Chargement...</p>
        }
      >
        <Contenu searchParams={searchParams} />
      </Suspense>
    </main>
  );
}