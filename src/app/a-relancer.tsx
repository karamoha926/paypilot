import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/money";
import { libelleRetard, todayInParis } from "@/lib/invoices/dates";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import {
  construireListes,
  type LigneRelanceBrute,
} from "@/lib/reminders/liste";

type Contact = { name: string };
type FactureLigne = {
  id: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  direction: string;
  contacts: Contact | Contact[] | null;
};
type Ligne = {
  id: string;
  step: string;
  invoices: FactureLigne | FactureLigne[] | null;
};

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const MAX = 5;

export default async function ARelancer() {
  // Dépend de l'utilisateur connecté : calculé à chaque visite.
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reminders")
    .select(
      "id, step, invoices(id, number, amount_cents, due_date, status, direction, contacts(name))"
    )
    .eq("status", "a_valider")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Erreur chargement des relances :", error.code);
    return (
      <p
        role="alert"
        className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
      >
        Impossible de charger la liste des relances. Réessayez dans un instant.
      </p>
    );
  }

  const lignes: LigneRelanceBrute[] = ((data ?? []) as unknown as Ligne[]).map(
    (l) => {
      const f = Array.isArray(l.invoices) ? l.invoices[0] : l.invoices;
      const contact = f
        ? Array.isArray(f.contacts)
          ? f.contacts[0]
          : f.contacts
        : null;
      return {
        id: l.id,
        step: l.step,
        facture: f
          ? {
              id: f.id,
              number: f.number,
              amountCents: f.amount_cents,
              dueDate: f.due_date,
              status: f.status,
              direction: f.direction,
              contactName: contact?.name ?? null,
            }
          : null,
      };
    }
  );

  const { aRelancer, reprises } = construireListes(lignes, todayInParis());
  if (aRelancer.length === 0 && reprises.length === 0) return null;

  return (
    <>
      {aRelancer.length > 0 && (
        <section className={CARTE}>
          <h2 className="text-xl font-bold text-[#0f1f3d]">
            À relancer aujourd’hui
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Aucun message ne part sans votre confirmation.{" "}
            <Link
              href="/parametres/matin"
              className="font-semibold text-emerald-700 underline"
            >
              Comment ça marche ?
            </Link>
          </p>
          <ul className="mt-3 space-y-3">
            {aRelancer.slice(0, MAX).map((r) => (
              <li
                key={r.reminderId}
                className={`rounded-xl border p-4 ${
                  r.enRetard
                    ? "border-red-200 bg-red-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-[#0f1f3d]">
                      {r.nom}
                    </p>
                    <p className="text-sm text-slate-600">Facture {r.numero}</p>
                  </div>
                  <p className="shrink-0 text-base font-bold text-[#0f1f3d]">
                    {formatCents(r.montantCents)}
                  </p>
                </div>
                <p
                  className={`mt-2 text-sm ${
                    r.enRetard ? "font-semibold text-red-700" : "text-slate-600"
                  }`}
                >
                  {LIBELLES_PALIERS[r.step]} · {r.libelle}
                </p>
                <Link
                  href={`/factures/relance?facture=${r.invoiceId}`}
                  className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
                >
                  Voir et envoyer
                </Link>
              </li>
            ))}
          </ul>
          {aRelancer.length > MAX && (
            <p className="mt-3 text-sm text-slate-600">
              … et {aRelancer.length - MAX} autre
              {aRelancer.length - MAX > 1 ? "s" : ""} dans « Voir toutes mes
              factures ».
            </p>
          )}
        </section>
      )}

      {reprises.length > 0 && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="text-xl font-bold text-[#0f1f3d]">
            À reprendre vous-même
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Ces factures ont 45 jours de retard ou plus. Les relances
            automatiques sont arrêtées : le mieux est de contacter directement
            le client.
          </p>
          <ul className="mt-3 space-y-3">
            {reprises.slice(0, MAX).map((r) => (
              <li
                key={r.reminderId}
                className="rounded-xl border border-amber-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-[#0f1f3d]">
                      {r.nom}
                    </p>
                    <p className="text-sm text-slate-600">Facture {r.numero}</p>
                  </div>
                  <p className="shrink-0 text-base font-bold text-[#0f1f3d]">
                    {formatCents(r.montantCents)}
                  </p>
                </div>
                <p className="mt-2 text-sm font-semibold text-red-700">
                  {libelleRetard(r.joursDeRetard)}
                </p>
              </li>
            ))}
          </ul>
          {reprises.length > MAX && (
            <p className="mt-3 text-sm text-slate-600">
              … et {reprises.length - MAX} autre
              {reprises.length - MAX > 1 ? "s" : ""} dans « Voir toutes mes
              factures ».
            </p>
          )}
        </section>
      )}
    </>
  );
}