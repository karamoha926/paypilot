import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/money";
import { formatDateFr } from "@/lib/invoices/affichage";
import BoutonRemettre from "./bouton-remettre";

type Ligne = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  paid_at: string | null;
  contacts: { name: string } | { name: string }[] | null;
};

const MAX = 50;
const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

const formatPaiement = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
});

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
    .select("id, direction, number, amount_cents, due_date, paid_at, contacts(name)")
    .eq("status", "payee")
    .order("paid_at", { ascending: false })
    .limit(MAX);

  if (error) {
    console.error("Erreur chargement factures payées :", error.code);
    return (
      <p
        role="alert"
        className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
      >
        Impossible de charger vos factures payées. Réessayez dans un instant.
      </p>
    );
  }

  const lignes = (data ?? []) as unknown as Ligne[];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">Factures payées</h1>

      {lignes.length === 0 ? (
        <div className={CARTE}>
          <p className="text-base text-slate-600">
            Aucune facture payée pour le moment.
          </p>
        </div>
      ) : (
        <section className={CARTE}>
          <ul className="space-y-3">
            {lignes.map((l) => {
              const contact = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
              const nom = contact?.name ?? "Contact inconnu";
              return (
                <li
                  key={l.id}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-[#0f1f3d]">
                        {nom}
                      </p>
                      <p className="text-sm text-slate-600">
                        Facture {l.number} ·{" "}
                        {l.direction === "a_encaisser"
                          ? "À encaisser"
                          : "À payer à un fournisseur"}
                      </p>
                    </div>
                    <p className="shrink-0 text-base font-bold text-[#0f1f3d]">
                      {formatCents(l.amount_cents)}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-emerald-700">
                      {l.paid_at
                        ? `Payée le ${formatPaiement.format(new Date(l.paid_at))}`
                        : "Payée"}
                    </span>
                    <span className="text-slate-500">
                      Échéance : {formatDateFr(l.due_date)}
                    </span>
                  </div>
                  <Link
                    href={`/factures/historique?facture=${l.id}`}
                    className="mt-3 flex h-12 w-full items-center justify-center text-base font-semibold text-emerald-700 underline"
                  >
                    Voir l’historique
                  </Link>
                  <BoutonRemettre
                    invoiceId={l.id}
                    description={`la facture ${l.number} de ${nom}`}
                  />
                </li>
              );
            })}
          </ul>
          {lignes.length === MAX && (
            <p className="mt-3 text-sm text-slate-600">
              Les {MAX} dernières factures payées sont affichées.
            </p>
          )}
        </section>
      )}

      <Link href="/factures" className={BOUTON_SECONDAIRE}>
        Retour à mes factures
      </Link>
    </div>
  );
}

export default function PageFacturesPayees() {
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