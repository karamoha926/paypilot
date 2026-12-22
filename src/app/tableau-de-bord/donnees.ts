import { createClient } from "@/lib/supabase/server";
import { lireTout } from "@/lib/supabase/lire-tout";
import type { InvoiceStatus } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import type { FactureSituation } from "@/lib/dashboard/situation";
import type { LigneRelanceBrute } from "@/lib/reminders/liste";

type Contact = { name: string; email: string | null };
type LigneFacture = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  paid_at: string | null;
  created_at: string;
  contact_id: string;
  contacts: Contact | Contact[] | null;
};

type ContactSimple = { name: string };
type FactureIncluse = {
  id: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  direction: string;
  contacts: ContactSimple | ContactSimple[] | null;
};
type LigneRelance = {
  id: string;
  step: string;
  invoices: FactureIncluse | FactureIncluse[] | null;
};

export type DonneesTableau = {
  nomEntreprise: string;
  factures: FactureSituation[];
  relances: LigneRelanceBrute[];
};

const estDirection = (v: string): v is Direction =>
  v === "a_encaisser" || v === "a_payer";
const estStatut = (v: string): v is InvoiceStatus =>
  v === "a_payer" || v === "payee";

/**
 * Charge tout ce dont le tableau de bord a besoin, en une fois.
 * La protection RLS limite chaque lecture aux données de l'entreprise connectée.
 * Lance une erreur si une lecture échoue : l'appelant affiche un message.
 */
export async function chargerDonneesTableau(
  userId: string
): Promise<DonneesTableau> {
  const supabase = await createClient();

  const [entreprise, lignesFactures, lignesRelances] = await Promise.all([
    supabase.from("companies").select("name").eq("owner_id", userId).maybeSingle(),
    lireTout((debut, fin) =>
      supabase
        .from("invoices")
        .select(
          "id, direction, number, amount_cents, due_date, status, paid_at, created_at, contact_id, contacts(name, email)"
        )
        .order("id")
        .range(debut, fin)
    ),
    lireTout((debut, fin) =>
      supabase
        .from("reminders")
        .select(
          "id, step, invoices(id, number, amount_cents, due_date, status, direction, contacts(name))"
        )
        .eq("status", "a_valider")
        .order("created_at", { ascending: true })
        .order("id")
        .range(debut, fin)
    ),
  ]);

  const factures: FactureSituation[] = [];
  for (const l of lignesFactures as LigneFacture[]) {
    if (!estDirection(l.direction) || !estStatut(l.status)) continue;
    const contact = Array.isArray(l.contacts) ? l.contacts[0] : l.contacts;
    factures.push({
      id: l.id,
      direction: l.direction,
      status: l.status,
      numero: l.number,
      amountCents: l.amount_cents,
      dueDate: l.due_date,
      paidAt: l.paid_at,
      createdAt: l.created_at,
      contactId: l.contact_id,
      contactNom: contact?.name ?? "Contact inconnu",
      contactEmail: contact?.email ?? null,
    });
  }

  const relances: LigneRelanceBrute[] = (lignesRelances as LigneRelance[]).map(
    (l) => {
      const facture = Array.isArray(l.invoices) ? l.invoices[0] : l.invoices;
      const contact = facture
        ? Array.isArray(facture.contacts)
          ? facture.contacts[0]
          : facture.contacts
        : null;
      return {
        id: l.id,
        step: l.step,
        facture: facture
          ? {
              id: facture.id,
              number: facture.number,
              amountCents: facture.amount_cents,
              dueDate: facture.due_date,
              status: facture.status,
              direction: facture.direction,
              contactName: contact?.name ?? null,
            }
          : null,
      };
    }
  );

  return {
    nomEntreprise: entreprise.data?.name ?? "votre entreprise",
    factures,
    relances,
  };
}