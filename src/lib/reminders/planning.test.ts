import { describe, expect, it } from "vitest";
import {
  planifierJournee,
  type FacturePlan,
  type PlanJournee,
  type RelancePlan,
} from "./planning";

const AUJOURDHUI = "2026-11-01";

const PLAN_VIDE: PlanJournee = {
  aPreparer: [],
  aAnnuler: [],
  reprisesManuelles: [],
  rappelsFournisseurs: [],
};

/** Date d'échéance d'une facture en retard de N jours (N négatif : à venir). */
function echeanceAvecRetard(jours: number): string {
  return new Date(Date.UTC(2026, 10, 1 - jours)).toISOString().slice(0, 10);
}

function facture(
  id: string,
  jours: number,
  extra: Partial<Pick<FacturePlan, "direction" | "status">> = {}
): FacturePlan {
  return {
    id,
    dueDate: echeanceAvecRetard(jours),
    direction: extra.direction ?? "a_encaisser",
    status: extra.status ?? "a_payer",
  };
}

/** Simule l'application du plan à la base, pour tester une 2e exécution. */
function appliquerPlan(relances: RelancePlan[], plan: PlanJournee): RelancePlan[] {
  const resultat = relances.map((r) =>
    plan.aAnnuler.some((a) => a.invoiceId === r.invoiceId && a.step === r.step)
      ? { ...r, status: "annulee" }
      : r
  );
  for (const p of plan.aPreparer) {
    resultat.push({ invoiceId: p.invoiceId, step: p.step, status: "a_valider" });
  }
  for (const p of plan.reprisesManuelles) {
    resultat.push({ invoiceId: p.invoiceId, step: "j_plus_45", status: "a_valider" });
  }
  return resultat;
}

function preparer(jours: number) {
  return planifierJournee([facture("a", jours)], [], AUJOURDHUI).aPreparer;
}

describe("planifierJournee", () => {
  it("ne fait rien sans facture", () => {
    expect(planifierJournee([], [], AUJOURDHUI)).toEqual(PLAN_VIDE);
  });

  it("prépare le rappel J-3 dans les 3 derniers jours avant l'échéance", () => {
    expect(preparer(-4)).toEqual([]);
    expect(preparer(-3)).toEqual([{ invoiceId: "a", step: "j_moins_3" }]);
    expect(preparer(-1)).toEqual([{ invoiceId: "a", step: "j_moins_3" }]);
    expect(preparer(0)).toEqual([{ invoiceId: "a", step: "j_moins_3" }]);
  });

  it("ne prépare rien pour 1 ou 2 jours de retard", () => {
    expect(preparer(1)).toEqual([]);
    expect(preparer(2)).toEqual([]);
  });

  it("prépare le bon palier à chaque seuil de retard", () => {
    const attendus: [number, string][] = [
      [3, "j_plus_3"],
      [14, "j_plus_3"],
      [15, "j_plus_15"],
      [29, "j_plus_15"],
      [30, "j_plus_30"],
      [44, "j_plus_30"],
    ];
    for (const [jours, step] of attendus) {
      expect(preparer(jours)).toEqual([{ invoiceId: "a", step }]);
    }
  });

  it("une facture ajoutée très en retard ne reçoit que le palier actuel", () => {
    expect(preparer(20)).toEqual([{ invoiceId: "a", step: "j_plus_15" }]);
  });

  it("ne prépare jamais deux fois le même palier, quel que soit son statut", () => {
    for (const status of ["a_valider", "envoi_en_cours", "envoyee", "echec", "annulee"]) {
      const plan = planifierJournee(
        [facture("a", 5)],
        [{ invoiceId: "a", step: "j_plus_3", status }],
        AUJOURDHUI
      );
      expect(plan.aPreparer).toEqual([]);
    }
  });

  it("une tâche exécutée deux fois ne crée aucun doublon", () => {
    const factures = [facture("a", 5), facture("b", -2)];
    const plan1 = planifierJournee(factures, [], AUJOURDHUI);
    expect(plan1.aPreparer).toHaveLength(2);

    const relances = appliquerPlan([], plan1);
    const plan2 = planifierJournee(factures, relances, AUJOURDHUI);
    expect(plan2).toEqual(PLAN_VIDE);
  });

  it("facture payée : annule ce qui attend, garde l'historique, ne prépare rien", () => {
    const plan = planifierJournee(
      [facture("a", 20, { status: "payee" })],
      [
        { invoiceId: "a", step: "j_plus_15", status: "a_valider" },
        { invoiceId: "a", step: "j_plus_3", status: "envoyee" },
      ],
      AUJOURDHUI
    );
    expect(plan.aAnnuler).toEqual([{ invoiceId: "a", step: "j_plus_15" }]);
    expect(plan.aPreparer).toEqual([]);
    expect(plan.reprisesManuelles).toEqual([]);
  });

  it("annule une relance en attente devenue périmée", () => {
    const plan = planifierJournee(
      [facture("a", 20)],
      [{ invoiceId: "a", step: "j_moins_3", status: "a_valider" }],
      AUJOURDHUI
    );
    expect(plan.aAnnuler).toEqual([{ invoiceId: "a", step: "j_moins_3" }]);
    expect(plan.aPreparer).toEqual([{ invoiceId: "a", step: "j_plus_15" }]);
  });

  it("à 45 jours de retard : plus de relance client, une seule reprise manuelle", () => {
    const f = facture("a", 45);
    const relances: RelancePlan[] = [
      { invoiceId: "a", step: "j_plus_30", status: "a_valider" },
    ];

    const plan1 = planifierJournee([f], relances, AUJOURDHUI);
    expect(plan1.aPreparer).toEqual([]);
    expect(plan1.reprisesManuelles).toEqual([{ invoiceId: "a" }]);
    expect(plan1.aAnnuler).toEqual([{ invoiceId: "a", step: "j_plus_30" }]);

    const plan2 = planifierJournee([f], appliquerPlan(relances, plan1), AUJOURDHUI);
    expect(plan2).toEqual(PLAN_VIDE);
  });

  it("fournisseurs : rappel à J-3 et le jour même, jamais de relance client", () => {
    const quand = (jours: number, extra = {}) =>
      planifierJournee([facture("s", jours, { direction: "a_payer", ...extra })], [], AUJOURDHUI);

    expect(quand(-3).rappelsFournisseurs).toEqual([
      { invoiceId: "s", quand: "dans_3_jours" },
    ]);
    expect(quand(0).rappelsFournisseurs).toEqual([
      { invoiceId: "s", quand: "aujourd_hui" },
    ]);
    expect(quand(-2).rappelsFournisseurs).toEqual([]);
    expect(quand(-4).rappelsFournisseurs).toEqual([]);
    expect(quand(5).rappelsFournisseurs).toEqual([]);
    expect(quand(-3, { status: "payee" }).rappelsFournisseurs).toEqual([]);
    expect(quand(30).aPreparer).toEqual([]);
  });

  it("émises et fournisseurs mélangées : chacune suit ses propres règles", () => {
    const plan = planifierJournee(
      [
        facture("c1", 15),
        facture("c2", -3),
        facture("s1", 15, { direction: "a_payer" }),
        facture("s2", -3, { direction: "a_payer" }),
      ],
      [],
      AUJOURDHUI
    );
    expect(plan.aPreparer).toEqual([
      { invoiceId: "c1", step: "j_plus_15" },
      { invoiceId: "c2", step: "j_moins_3" },
    ]);
    expect(plan.rappelsFournisseurs).toEqual([
      { invoiceId: "s2", quand: "dans_3_jours" },
    ]);
  });
});