import { describe, expect, it, vi } from "vitest";
import { executerTacheQuotidienne } from "./executer";
import { fauxAdmin, type Appel, type Regle, type Resultat } from "./faux-supabase";

const AUJOURDHUI = "2026-11-12";
const MAINTENANT = "2026-11-12T12:00:00.000Z";
const SOCIETE = "11111111-1111-4111-8111-111111111111";
const AUTRE = "22222222-2222-4222-8222-222222222222";

function ilYA(minutes: number): string {
  return new Date(Date.parse(MAINTENANT) - minutes * 60_000).toISOString();
}

function echeance(joursDeRetard: number): string {
  return new Date(Date.UTC(2026, 10, 12 - joursDeRetard))
    .toISOString()
    .slice(0, 10);
}

function facture(id: string, jours: number) {
  return {
    id,
    direction: "a_encaisser",
    status: "a_payer",
    due_date: echeance(jours),
  };
}

type Monde = {
  entreprises?: { id: string }[];
  factures?: Record<string, unknown[]>;
  relances?: Record<string, unknown[]>;
  desactivees?: Record<string, unknown[]>;
  erreurPaliers?: Record<string, { code?: string }>;
  insertionRun?: () => Resultat;
  repriseRun?: Resultat;
  repriseBloquee?: Resultat;
  relancesBloquees?: Record<string, unknown[]>;
};

function reglePour(monde: Monde): Regle {
  return (appel: Appel): Resultat => {
    if (appel.table === "companies" && appel.methode === "select") {
      return { data: monde.entreprises ?? [], error: null };
    }

    if (appel.table === "daily_runs" && appel.methode === "insert") {
      return monde.insertionRun?.() ?? { data: null, error: null };
    }

    if (appel.table === "daily_runs" && appel.methode === "update") {
      if (appel.filtres["started_at"]) {
        return monde.repriseBloquee ?? { data: [], error: null };
      }
      if (appel.filtres["status"]?.includes("echec")) {
        return monde.repriseRun ?? { data: [], error: null };
      }
      return { data: null, error: null };
    }

    const societe = appel.filtres["company_id"]?.[0] as string | undefined;

    if (appel.table === "invoices" && appel.methode === "select") {
      return { data: monde.factures?.[societe ?? ""] ?? [], error: null };
    }

    if (appel.table === "reminders" && appel.methode === "select") {
      if (appel.selection?.includes("provider_message_id")) {
        return { data: monde.relancesBloquees?.[societe ?? ""] ?? [], error: null };
      }
      return { data: monde.relances?.[societe ?? ""] ?? [], error: null };
    }

    if (appel.table === "email_templates" && appel.methode === "select") {
      const erreur = monde.erreurPaliers?.[societe ?? ""];
      if (erreur) return { data: null, error: erreur };
      return { data: monde.desactivees?.[societe ?? ""] ?? [], error: null };
    }

    if (appel.table === "reminders" && appel.methode === "upsert") {
      const lignes = Array.isArray(appel.valeurs) ? appel.valeurs : [];
      return {
        data: lignes.map((_, index) => ({ id: `relance-${index}` })),
        error: null,
      };
    }

    if (appel.table === "reminders" && appel.methode === "update") {
      return { data: [{ id: "relance-generee" }], error: null };
    }

    return { data: [], error: null };
  };
}

function upserts(appels: Appel[]): Appel[] {
  return appels.filter(
    (a) => a.table === "reminders" && a.methode === "upsert"
  );
}

function misesAJourRun(appels: Appel[]): Appel[] {
  return appels.filter(
    (a) =>
      a.table === "daily_runs" &&
      a.methode === "update" &&
      !a.filtres["status"]
  );
}

function statut(appel: Appel): string | undefined {
  return (appel.valeurs as { status?: string } | undefined)?.status;
}

describe("executerTacheQuotidienne", () => {
  it("run nominal : la relance due est préparée à valider et le run passe termine (aucun email envoyé ici)", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        factures: { [SOCIETE]: [facture("f1", 20)] },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume).toEqual({
      date: AUJOURDHUI,
      entreprises: 1,
      traitees: 1,
      dejaTraitees: 0,
      echecs: 0,
      relancesPreparees: 1,
      relancesAnnulees: 0,
      reprisesManuelles: 0,
      rappelsFournisseurs: 0,
    });
    expect(upserts(appels)).toHaveLength(1);
    expect(upserts(appels)[0].valeurs).toEqual([
      {
        company_id: SOCIETE,
        invoice_id: "f1",
        step: "j_plus_15",
        status: "a_valider",
        scheduled_for: AUJOURDHUI,
      },
    ]);
    expect(upserts(appels)[0].options).toEqual({
      onConflict: "invoice_id,step",
      ignoreDuplicates: true,
    });
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "termine")?.valeurs
    ).toMatchObject({
      status: "termine",
      prepared_count: 1,
      recap_status: "a_envoyer",
    });
    expect(
      appels.some(
        (a) =>
          a.table === "reminders" &&
          a.methode === "update" &&
          statut(a) === "envoyee"
      )
    ).toBe(false);
  });

  it("une relance bloquée à vérifier force le récap même sans nouvelle préparation", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        relancesBloquees: {
          [SOCIETE]: [
            {
              id: "r-bloquee",
              provider_message_id: null,
              envoi_started_at: null,
            },
          ],
        },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume.relancesPreparees).toBe(0);
    expect(upserts(appels)).toHaveLength(0);
    expect(
      appels.some(
        (a) =>
          a.table === "reminders" &&
          a.methode === "update" &&
          statut(a) === "a_verifier"
      )
    ).toBe(true);
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "termine")?.valeurs
    ).toMatchObject({ recap_status: "a_envoyer" });
  });

  it("aucune facture à relancer : rien n'est préparé et le run passe termine en non_necessaire", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({ entreprises: [{ id: SOCIETE }] })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume).toMatchObject({
      traitees: 1,
      relancesPreparees: 0,
      relancesAnnulees: 0,
      reprisesManuelles: 0,
    });
    expect(upserts(appels)).toHaveLength(0);
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "termine")?.valeurs
    ).toMatchObject({
      status: "termine",
      prepared_count: 0,
      recap_status: "non_necessaire",
    });
  });

  it("une entreprise en échec est marquée echec et les autres continuent", async () => {
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }, { id: AUTRE }],
        factures: { [SOCIETE]: [facture("f1", 20)], [AUTRE]: [facture("f2", 20)] },
        erreurPaliers: { [SOCIETE]: { code: "500" } },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume).toMatchObject({
      entreprises: 2,
      traitees: 1,
      echecs: 1,
      relancesPreparees: 1,
    });
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "echec")?.valeurs
    ).toMatchObject({
      status: "echec",
      error_message: "Lecture des paliers impossible (500)",
    });
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "termine")?.valeurs
    ).toMatchObject({ status: "termine", prepared_count: 1 });
    expect(upserts(appels)[0].valeurs).toEqual([
      expect.objectContaining({ invoice_id: "f2" }),
    ]);
    expect(journal).toHaveBeenCalledWith(
      "Échec de la tâche quotidienne pour une entreprise :",
      "Lecture des paliers impossible (500)"
    );
    journal.mockRestore();
  });

  it("run bloqué sous le TTL : une reservation en_cours recente n'est pas reprise", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        factures: { [SOCIETE]: [facture("f1", 20)] },
        insertionRun: () => ({ data: null, error: { code: "23505" } }),
        repriseRun: { data: [], error: null },
        repriseBloquee: { data: [], error: null },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume).toMatchObject({
      traitees: 0,
      dejaTraitees: 1,
      echecs: 0,
      relancesPreparees: 0,
    });
    const reprise = appels.find(
      (a) =>
        a.table === "daily_runs" &&
        a.methode === "update" &&
        a.filtres["started_at"]
    );
    expect(reprise?.filtres["started_at"]).toEqual([{ lte: ilYA(30) }]);
    expect(reprise?.filtres["status"]).toEqual(["en_cours"]);
    expect(appels.some((a) => a.table === "invoices")).toBe(false);
    expect(upserts(appels)).toHaveLength(0);
  });

  it("run bloqué au-delà du TTL : la reservation en_cours est reprise et traitée", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        factures: { [SOCIETE]: [facture("f1", 20)] },
        insertionRun: () => ({ data: null, error: { code: "23505" } }),
        repriseRun: { data: [], error: null },
        repriseBloquee: { data: [{ id: "run-bloque" }], error: null },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume).toMatchObject({
      traitees: 1,
      dejaTraitees: 0,
      echecs: 0,
      relancesPreparees: 1,
    });
    const reprise = appels.find(
      (a) =>
        a.table === "daily_runs" &&
        a.methode === "update" &&
        a.filtres["started_at"]
    );
    expect(
      (reprise?.valeurs as { started_at?: string } | undefined)?.started_at
    ).toBe(MAINTENANT);
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "termine")?.valeurs
    ).toMatchObject({ status: "termine" });
  });

  it("un run en echec est repris et traite normalement", async () => {
    const { admin } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        factures: { [SOCIETE]: [facture("f1", 20)] },
        insertionRun: () => ({ data: null, error: { code: "23505" } }),
        repriseRun: { data: [{ id: "run-repris" }], error: null },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume).toMatchObject({
      traitees: 1,
      dejaTraitees: 0,
      relancesPreparees: 1,
    });
  });

  it("une relance deja en attente pour le bon palier n'est pas préparée deux fois", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        factures: { [SOCIETE]: [facture("f1", 20)] },
        relances: {
          [SOCIETE]: [
            {
              invoice_id: "f1",
              step: "j_plus_15",
              status: "a_valider",
            },
          ],
        },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume.relancesPreparees).toBe(0);
    expect(upserts(appels)).toHaveLength(0);
    expect(
      misesAJourRun(appels).find((a) => statut(a) === "termine")?.valeurs
    ).toMatchObject({ recap_status: "non_necessaire" });
  });

  it("deux factures dues au même palier donnent un seul upsert groupé", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour({
        entreprises: [{ id: SOCIETE }],
        factures: {
          [SOCIETE]: [facture("f1", 20), facture("f2", 21)],
        },
      })
    );

    const resume = await executerTacheQuotidienne(admin, AUJOURDHUI, MAINTENANT);

    expect(resume.relancesPreparees).toBe(2);
    expect(upserts(appels)).toHaveLength(1);
    expect(upserts(appels)[0].valeurs).toEqual([
      expect.objectContaining({ invoice_id: "f1", step: "j_plus_15" }),
      expect.objectContaining({ invoice_id: "f2", step: "j_plus_15" }),
    ]);
  });
});
