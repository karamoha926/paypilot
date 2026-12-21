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

const CARTE = "rounded-2xl bg-surface p-5 shadow-sm";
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
        className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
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
          <h2 className="text-xl font-bold text-ink">
            À relancer aujourd’hui
          </h2>
          <p className="mt-1 text-sm text-muted">
            Aucun message ne part sans votre confirmation.{" "}
            <Link
              href="/parametres/matin"
              className="font-semibold text-brand-text underline"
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
                    ? "border-danger-line bg-danger-soft"
                    : "border-line bg-surface"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">
                      {r.nom}
                    </p>
                    <p className="text-sm text-muted">Facture {r.numero}</p>
                  </div>
                  <p className="shrink-0 text-base font-bold text-ink">
                    {formatCents(r.montantCents)}
                  </p>
                </div>
                <p
                  className={`mt-2 text-sm ${
                    r.enRetard ? "font-semibold text-danger" : "text-muted"
                  }`}
                >
                  {LIBELLES_PALIERS[r.step]} · {r.libelle}
                </p>
                <Link
                  href={`/factures/relance?facture=${r.invoiceId}`}
                  className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-hover"
                >
                  Voir et envoyer
                </Link>
              </li>
            ))}
          </ul>
          {aRelancer.length > MAX && (
            <p className="mt-3 text-sm text-muted">
              … et {aRelancer.length - MAX} autre
              {aRelancer.length - MAX > 1 ? "s" : ""} dans « Voir toutes mes
              factures ».
            </p>
          )}
        </section>
      )}

      {reprises.length > 0 && (
        <section className="rounded-2xl border border-warning-line bg-warning-soft p-5">
          <h2 className="text-xl font-bold text-ink">
            À reprendre vous-même
          </h2>
          <p className="mt-1 text-sm text-body">
            Ces factures ont 45 jours de retard ou plus. Les relances
            automatiques sont arrêtées : le mieux est de contacter directement
            le client.
          </p>
          <ul className="mt-3 space-y-3">
            {reprises.slice(0, MAX).map((r) => (
              <li
                key={r.reminderId}
                className="rounded-xl border border-warning-line bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">
                      {r.nom}
                    </p>
                    <p className="text-sm text-muted">Facture {r.numero}</p>
                  </div>
                  <p className="shrink-0 text-base font-bold text-ink">
                    {formatCents(r.montantCents)}
                  </p>
                </div>
                <p className="mt-2 text-sm font-semibold text-danger">
                  {libelleRetard(r.joursDeRetard)}
                </p>
              </li>
            ))}
          </ul>
          {reprises.length > MAX && (
            <p className="mt-3 text-sm text-muted">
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