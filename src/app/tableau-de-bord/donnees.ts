import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { lireTout } from "@/lib/supabase/lire-tout";
import type { InvoiceStatus } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import type { FactureSituation } from "@/lib/dashboard/situation";
import type { LigneRelanceBrute } from "@/lib/reminders/liste";
import type { LigneHistoriqueBrute } from "@/lib/dashboard/relances";

type Client = Awaited<ReturnType<typeof createClient>>;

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

type FactureHistorique = {
  id: string;
  number: string;
  amount_cents: number;
  contacts: ContactSimple | ContactSimple[] | null;
};
type LigneHistorique = {
  id: string;
  step: string;
  status: string;
  scheduled_for: string;
  sent_at: string | null;
  created_at: string;
  to_email: string | null;
  subject: string | null;
  is_test: boolean;
  error_message: string | null;
  invoices: FactureHistorique | FactureHistorique[] | null;
};

export type DonneesTableau = {
  nomEntreprise: string;
  factures: FactureSituation[];
  relances: LigneRelanceBrute[];
};

const estDirection = (v: string): v is Direction => v === "a_encaisser" || v === "a_payer";
const estStatut = (v: string): v is InvoiceStatus => v === "a_payer" || v === "payee";
const premier = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

/** Redirige vers la connexion si personne n'est connecté ; sinon renvoie l'identifiant. */
export async function exigerUtilisateur(): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/connexion");
  return data.user.id;
}

async function lireFactures(supabase: Client): Promise<FactureSituation[]> {
  const lignes = (await lireTout((debut, fin) =>
    supabase
      .from("invoices")
      .select(
        "id, direction, number, amount_cents, due_date, status, paid_at, created_at, contact_id, contacts(name, email)"
      )
      .order("id")
      .range(debut, fin)
  )) as LigneFacture[];

  const factures: FactureSituation[] = [];
  for (const l of lignes) {
    if (!estDirection(l.direction) || !estStatut(l.status)) continue;
    const contact = premier(l.contacts);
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
  return factures;
}

/** Toutes les factures de l'entreprise connectée (la protection RLS fait le tri). */
export async function chargerFactures(): Promise<FactureSituation[]> {
  return lireFactures(await createClient());
}

export async function chargerDonneesTableau(userId: string): Promise<DonneesTableau> {
  const supabase = await createClient();

  const [entreprise, factures, lignesRelances] = await Promise.all([
    supabase.from("companies").select("name").eq("owner_id", userId).maybeSingle(),
    lireFactures(supabase),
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

  const relances: LigneRelanceBrute[] = (lignesRelances as LigneRelance[]).map((l) => {
    const facture = premier(l.invoices);
    const contact = facture ? premier(facture.contacts) : null;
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
  });

  return { nomEntreprise: entreprise.data?.name ?? "votre entreprise", factures, relances };
}

/** Les 300 dernières relances, tous états confondus. */
export async function chargerHistoriqueRelances(): Promise<LigneHistoriqueBrute[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reminders")
    .select(
      "id, step, status, scheduled_for, sent_at, created_at, to_email, subject, is_test, error_message, invoices(id, number, amount_cents, contacts(name))"
    )
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw new Error(`Lecture des relances impossible (${error.code ?? "inconnu"})`);

  return ((data ?? []) as unknown as LigneHistorique[]).map((l) => {
    const facture = premier(l.invoices);
    const contact = facture ? premier(facture.contacts) : null;
    return {
      id: l.id,
      step: l.step,
      status: l.status,
      scheduledFor: l.scheduled_for,
      sentAt: l.sent_at,
      createdAt: l.created_at,
      toEmail: l.to_email,
      subject: l.subject,
      isTest: l.is_test,
      errorMessage: l.error_message,
      factureId: facture?.id ?? null,
      numero: facture?.number ?? null,
      montantCents: facture?.amount_cents ?? null,
      contactNom: contact?.name ?? null,
    };
  });
}