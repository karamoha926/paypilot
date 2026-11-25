import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { envoyerRelance } from "./envoyer";
import { fauxAdmin, type Appel } from "@/lib/daily/faux-supabase";

const MAINTENANT = "2026-11-12T12:00:00.000Z";
const FACTURE_ID = "33333333-3333-4333-8333-333333333333";
const SOCIETE = "11111111-1111-4111-8111-111111111111";

const { revalidatePath, createClient, envoyerEmail, lireConfigEnvoi, chargerModele } =
  vi.hoisted(() => ({
    revalidatePath: vi.fn(),
    createClient: vi.fn(),
    envoyerEmail: vi.fn(),
    lireConfigEnvoi: vi.fn(),
    chargerModele: vi.fn(),
  }));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/email/envoi", () => ({ envoyerEmail, lireConfigEnvoi }));
vi.mock("@/lib/reminders/modele-entreprise", () => ({ chargerModele }));

function echeance(jours: number): string {
  return new Date(Date.UTC(2026, 10, 12 - jours)).toISOString().slice(0, 10);
}

function fakeSupabase(statutExistant: string, avecProvider: boolean) {
  return fauxAdmin((appel: Appel) => {
    if (appel.table === "invoices" && appel.methode === "select") {
      if (appel.selection === "status") {
        return { data: { status: "a_payer" }, error: null };
      }
      return {
        data: {
          id: FACTURE_ID,
          company_id: SOCIETE,
          direction: "a_encaisser",
          number: "N-1",
          amount_cents: 10000,
          due_date: echeance(20),
          status: "a_payer",
          contacts: { name: "Client", email: "client@exemple.fr" },
        },
        error: null,
      };
    }

    if (appel.table === "companies" && appel.methode === "select") {
      return { data: { name: "Plomberie Martin" }, error: null };
    }

    if (appel.table === "reminders" && appel.methode === "select") {
      if (appel.selection?.includes("provider_message_id")) {
        return {
          data: avecProvider
            ? [
                {
                  id: "r1",
                  provider_message_id: "re_abc",
                  envoi_started_at: "2026-11-12T10:00:00.000Z",
                },
              ]
            : [],
          error: null,
        };
      }
      return { data: { status: statutExistant }, error: null };
    }

    if (appel.table === "reminders" && appel.methode === "insert") {
      return { data: null, error: { code: "23505" } };
    }

    if (appel.table === "reminders" && appel.methode === "update") {
      return { data: [], error: null };
    }

    return { data: [], error: null };
  }, {}, { id: "o1", email: "proprietaire@exemple.fr" });
}

describe("envoyerRelance après incident", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(MAINTENANT));
    lireConfigEnvoi.mockReturnValue({
      apiKey: "cle",
      from: "Relances <test@exemple.fr>",
      mode: "reel",
      testRecipient: undefined,
    });
    chargerModele.mockResolvedValue({ subject: "Objet", body: "Corps" });
    envoyerEmail.mockResolvedValue({
      ok: true,
      id: "re_nouveau",
      destinataire: "client@exemple.fr",
      sujet: "Objet",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("une relance a_verifier n'est jamais renvoyée", async () => {
    const { admin, appels } = fakeSupabase("a_verifier", false);
    createClient.mockResolvedValue(admin);

    const resultat = await envoyerRelance(FACTURE_ID);

    expect(resultat.ok).toBe(false);
    expect(resultat.message).toContain("vérifiée manuellement");
    expect(envoyerEmail).not.toHaveBeenCalled();
    expect(appels.some((a) => a.selection?.includes("provider_message_id"))).toBe(
      true
    );
  });

  it("une relance deja rapportée par le fournisseur n'est pas renvoyée", async () => {
    const { admin } = fakeSupabase("envoyee", true);
    createClient.mockResolvedValue(admin);

    const resultat = await envoyerRelance(FACTURE_ID);

    expect(resultat.ok).toBe(false);
    expect(resultat.message).toContain("déjà été envoyée");
    expect(envoyerEmail).not.toHaveBeenCalled();
  });
});
