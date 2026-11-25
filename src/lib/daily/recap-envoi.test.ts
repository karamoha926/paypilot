import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fauxAdmin, type Appel, type Regle, type Resultat } from "./faux-supabase";
import { envoyerRecapsDuJour } from "./recap-envoi";

const AUJOURDHUI = "2026-11-12";
const HIER = "2026-11-11";

const { envoyerEmail, lireConfigEnvoi } = vi.hoisted(() => ({
  envoyerEmail: vi.fn(),
  lireConfigEnvoi: vi.fn(),
}));

vi.mock("@/lib/email/envoi", () => ({ envoyerEmail, lireConfigEnvoi }));

function echeance(joursDeRetard: number): string {
  return new Date(Date.UTC(2026, 10, 12 - joursDeRetard))
    .toISOString()
    .slice(0, 10);
}

function facture(id: string, jours: number) {
  return {
    id,
    direction: "a_encaisser",
    number: `N-${id}`,
    amount_cents: 10000,
    due_date: echeance(jours),
    status: "a_payer",
    contacts: { name: `Client ${id}` },
  };
}

function relance(
  id: string,
  invoiceId: string,
  step: string,
  scheduledFor: string = AUJOURDHUI,
  status = "a_valider"
) {
  return {
    id,
    invoice_id: invoiceId,
    step,
    scheduled_for: scheduledFor,
    status,
  };
}

type Monde = {
  runs: { id: string; company_id: string }[];
  entreprises: Record<string, { name: string; owner_id: string }>;
  factures?: Record<string, unknown[]>;
  relances?: Record<string, unknown[]>;
  reservation?: (appel: Appel) => Resultat;
};

function reglePour(monde: Monde): Regle {
  return (appel: Appel): Resultat => {
    if (appel.table === "daily_runs" && appel.methode === "select") {
      return { data: monde.runs, error: null };
    }

    if (appel.table === "daily_runs" && appel.methode === "update") {
      if (appel.filtres["recap_status"]) {
        return (
          monde.reservation?.(appel) ?? {
            data: [{ id: appel.filtres["id"]?.[0] }],
            error: null,
          }
        );
      }
      return { data: null, error: null };
    }

    if (appel.table === "companies" && appel.methode === "select") {
      const id = appel.filtres["id"]?.[0] as string;
      return { data: monde.entreprises[id] ?? null, error: null };
    }

    if (appel.table === "invoices" && appel.methode === "select") {
      const societe = appel.filtres["company_id"]?.[0] as string;
      return { data: monde.factures?.[societe] ?? [], error: null };
    }

    if (appel.table === "reminders" && appel.methode === "select") {
      const societe = appel.filtres["company_id"]?.[0] as string;
      return { data: monde.relances?.[societe] ?? [], error: null };
    }

    return { data: [], error: null };
  };
}

function notes(appels: Appel[]): Appel[] {
  return appels.filter(
    (a) =>
      a.table === "daily_runs" &&
      a.methode === "update" &&
      !a.filtres["recap_status"]
  );
}

function notePour(appels: Appel[], id: string): Record<string, unknown> {
  const note = notes(appels).find((a) => a.filtres["id"]?.includes(id));
  return (note?.valeurs ?? {}) as Record<string, unknown>;
}

describe("envoyerRecapsDuJour", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("APP_URL", "https://exemple.fr/");
    lireConfigEnvoi.mockReturnValue({
      apiKey: "cle-de-test",
      from: "Relances <onboarding@resend.dev>",
      mode: "reel",
      testRecipient: undefined,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("0 relance : aucun email n'est envoyé et le run passe non_necessaire", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        runs: [{ id: "run-1", company_id: "s1" }],
        entreprises: { s1: { name: "Plomberie Martin", owner_id: "o1" } },
        factures: { s1: [facture("f1", 20)] },
        relances: { s1: [] },
      })
    );

    const resume = await envoyerRecapsDuJour(admin, AUJOURDHUI);

    expect(resume).toEqual({
      aTraiter: 1,
      envoyes: 0,
      sansObjet: 1,
      ignores: 0,
      echecs: 0,
    });
    expect(envoyerEmail).not.toHaveBeenCalled();
    expect(notePour(appels, "run-1")).toMatchObject({
      recap_status: "non_necessaire",
    });
  });

  it("1 relance : le récap contient la relance du jour et part avec une clé stable", async () => {
    envoyerEmail.mockResolvedValue({
      ok: true,
      id: "re_1",
      destinataire: "proprietaire@exemple.fr",
      sujet: "Relances du 12/11/2026 : 1 action à faire",
    });
    const { admin, appels } = fauxAdmin(
      reglePour({
        runs: [{ id: "run-1", company_id: "s1" }],
        entreprises: { s1: { name: "Plomberie Martin", owner_id: "o1" } },
        factures: { s1: [facture("f1", 20)] },
        relances: { s1: [relance("r1", "f1", "j_plus_15")] },
      })
    );

    const resume = await envoyerRecapsDuJour(admin, AUJOURDHUI);

    expect(resume).toMatchObject({ envoyes: 1, echecs: 0 });
    expect(envoyerEmail).toHaveBeenCalledTimes(1);
    const email = envoyerEmail.mock.calls[0][0];
    expect(email.to).toBe("proprietaire@exemple.fr");
    expect(email.idempotencyKey).toBe("recap-run-1");
    expect(email.subject).toContain("1 action à faire");
    expect(email.text).toContain("Client f1");
    expect(email.text).toContain("N-f1");
    expect(notePour(appels, "run-1")).toMatchObject({
      recap_status: "envoye",
      recap_message_id: "re_1",
    });
  });

  it("plusieurs relances : le récap les liste toutes et signale les attentes anterieures", async () => {
    envoyerEmail.mockResolvedValue({
      ok: true,
      id: "re_2",
      destinataire: "proprietaire@exemple.fr",
      sujet: "sujet",
    });
    const { admin } = fauxAdmin(
      reglePour({
        runs: [{ id: "run-1", company_id: "s1" }],
        entreprises: { s1: { name: "Plomberie Martin", owner_id: "o1" } },
        factures: {
          s1: [facture("f1", 20), facture("f2", 35), facture("f3", 25)],
        },
        relances: {
          s1: [
            relance("r1", "f1", "j_plus_15"),
            relance("r2", "f2", "j_plus_30"),
            relance("r3", "f3", "j_plus_15", HIER),
          ],
        },
      })
    );

    const resume = await envoyerRecapsDuJour(admin, AUJOURDHUI);

    expect(resume).toMatchObject({ envoyes: 1, echecs: 0 });
    expect(envoyerEmail).toHaveBeenCalledTimes(1);
    const email = envoyerEmail.mock.calls[0][0];
    expect(email.subject).toContain("2 actions à faire");
    expect(email.text).toContain("À RELANCER (2)");
    expect(email.text).toContain("N-f1");
    expect(email.text).toContain("N-f2");
    expect(email.text).not.toContain("N-f3");
    expect(email.text).toContain("1 autre relance attend déjà votre validation.");
  });

  it("une relance a_verifier remonte dans le récap même sans nouvelle relance", async () => {
    envoyerEmail.mockResolvedValue({
      ok: true,
      id: "re_verif",
      destinataire: "proprietaire@exemple.fr",
      sujet: "sujet",
    });
    const { admin } = fauxAdmin(
      reglePour({
        runs: [{ id: "run-1", company_id: "s1" }],
        entreprises: { s1: { name: "Plomberie Martin", owner_id: "o1" } },
        factures: { s1: [facture("f1", 20)] },
        relances: {
          s1: [relance("r1", "f1", "j_plus_15", AUJOURDHUI, "a_verifier")],
        },
      })
    );

    const resume = await envoyerRecapsDuJour(admin, AUJOURDHUI);

    expect(resume).toMatchObject({ envoyes: 1, sansObjet: 0 });
    expect(envoyerEmail).toHaveBeenCalledTimes(1);
    const email = envoyerEmail.mock.calls[0][0];
    expect(email.subject).toContain("1 action à faire");
    expect(email.text).toContain("À VÉRIFIER MANUELLEMENT (1)");
    expect(email.text).not.toContain("À RELANCER");
  });

  it("échec d'envoi : le run passe echec et les envois suivants continuent", async () => {
    envoyerEmail
      .mockResolvedValueOnce({ ok: false, message: "Limite d'envoi atteinte." })
      .mockResolvedValueOnce({
        ok: true,
        id: "re_4",
        destinataire: "autre@exemple.fr",
        sujet: "sujet",
      });
    const { admin, appels } = fauxAdmin(
      reglePour({
        runs: [
          { id: "run-1", company_id: "s1" },
          { id: "run-2", company_id: "s2" },
        ],
        entreprises: {
          s1: { name: "Plomberie Martin", owner_id: "o1" },
          s2: { name: " peinture", owner_id: "o2" },
        },
        factures: {
          s1: [facture("f1", 20)],
          s2: [facture("f2", 20)],
        },
        relances: {
          s1: [relance("r1", "f1", "j_plus_15")],
          s2: [relance("r2", "f2", "j_plus_15")],
        },
      })
    );

    const resume = await envoyerRecapsDuJour(admin, AUJOURDHUI);

    expect(resume).toEqual({
      aTraiter: 2,
      envoyes: 1,
      sansObjet: 0,
      ignores: 0,
      echecs: 1,
    });
    expect(envoyerEmail).toHaveBeenCalledTimes(2);
    expect(envoyerEmail.mock.calls[1][0].idempotencyKey).toBe("recap-run-2");
    expect(notePour(appels, "run-1")).toMatchObject({
      recap_status: "echec",
      error_message: "Récapitulatif : Limite d'envoi atteinte.",
    });
    expect(notePour(appels, "run-2")).toMatchObject({
      recap_status: "envoye",
      recap_message_id: "re_4",
    });
  });

  it("un récap déjà réservé n'est pas renvoyé (une seule réservation gagne)", async () => {
    envoyerEmail.mockResolvedValue({
      ok: true,
      id: "re_5",
      destinataire: "proprietaire@exemple.fr",
      sujet: "sujet",
    });
    let reservations = 0;
    const { admin } = fauxAdmin(
      reglePour({
        runs: [{ id: "run-1", company_id: "s1" }],
        entreprises: { s1: { name: "Plomberie Martin", owner_id: "o1" } },
        factures: { s1: [facture("f1", 20)] },
        relances: { s1: [relance("r1", "f1", "j_plus_15")] },
        reservation: () =>
          ++reservations === 1
            ? { data: [{ id: "run-1" }], error: null }
            : { data: [], error: null },
      })
    );

    const premier = await envoyerRecapsDuJour(admin, AUJOURDHUI);
    const second = await envoyerRecapsDuJour(admin, AUJOURDHUI);

    expect(premier).toMatchObject({ envoyes: 1 });
    expect(second).toMatchObject({ ignores: 1, envoyes: 0 });
    expect(envoyerEmail).toHaveBeenCalledTimes(1);
  });
});
