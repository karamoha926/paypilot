import { describe, expect, it } from "vitest";
import { paliersActifsDepuis } from "./personnalisation";
import { planifierJournee, type FacturePlan } from "./planning";

const AUJOURDHUI = "2026-11-01";

/** Date d'échéance d'une facture en retard de N jours (N négatif : à venir). */
function echeance(jours: number): string {
  return new Date(Date.UTC(2026, 10, 1 - jours)).toISOString().slice(0, 10);
}

function facture(id: string, jours: number, direction: "a_encaisser" | "a_payer" = "a_encaisser"): FacturePlan {
  return { id, dueDate: echeance(jours), direction, status: "a_payer" };
}

describe("paliers désactivés", () => {
  it("un palier désactivé n'est pas préparé et n'est pas remplacé par un autre", () => {
    const actifs = paliersActifsDepuis(["j_plus_15"]);
    const plan = planifierJournee([facture("a", 20)], [], AUJOURDHUI, actifs);
    expect(plan.aPreparer).toEqual([]);
  });

  it("annule les relances en attente d'un palier désactivé", () => {
    const actifs = paliersActifsDepuis(["j_plus_15"]);
    const plan = planifierJournee(
      [facture("a", 20)],
      [{ invoiceId: "a", step: "j_plus_15", status: "a_valider" }],
      AUJOURDHUI,
      actifs
    );
    expect(plan.aAnnuler).toEqual([{ invoiceId: "a", step: "j_plus_15" }]);
    expect(plan.aPreparer).toEqual([]);
  });

  it("garde les autres paliers actifs", () => {
    const actifs = paliersActifsDepuis(["j_plus_15"]);
    const plan = planifierJournee([facture("a", 5), facture("b", 35)], [], AUJOURDHUI, actifs);
    expect(plan.aPreparer).toEqual([
      { invoiceId: "a", step: "j_plus_3" },
      { invoiceId: "b", step: "j_plus_30" },
    ]);
  });

  it("signale toujours la reprise manuelle à 45 jours, même si tous les paliers sont désactivés", () => {
    const aucun = paliersActifsDepuis(["j_moins_3", "j_plus_3", "j_plus_15", "j_plus_30"]);
    const plan = planifierJournee([facture("a", 50)], [], AUJOURDHUI, aucun);
    expect(plan.reprisesManuelles).toEqual([{ invoiceId: "a" }]);
    expect(plan.aPreparer).toEqual([]);
  });

  it("sans réglage, tous les paliers restent actifs et les rappels fournisseurs sont inchangés", () => {
    const plan = planifierJournee(
      [facture("a", 20), facture("s", -3, "a_payer")],
      [],
      AUJOURDHUI
    );
    expect(plan.aPreparer).toEqual([{ invoiceId: "a", step: "j_plus_15" }]);
    expect(plan.rappelsFournisseurs).toEqual([
      { invoiceId: "s", quand: "dans_3_jours" },
    ]);
  });
});