import { describe, expect, it } from "vitest";
import type { InvoiceStatus } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import { calculerTableauDeBord, type FactureTableau } from "./calcul";
import { libelleFacturesImpayees } from "./libelles";

const AUJOURDHUI = "2026-11-01";

let compteur = 0;
function facture(champs: {
  dueDate: string;
  direction?: Direction;
  status?: InvoiceStatus;
  amountCents?: number;
}): FactureTableau {
  compteur += 1;
  return {
    id: `f${compteur}`,
    direction: champs.direction ?? "a_encaisser",
    status: champs.status ?? "a_payer",
    amountCents: champs.amountCents ?? 10000,
    dueDate: champs.dueDate,
  };
}

const BILAN_VIDE = {
  retardCount: 0,
  retardTotalCents: 0,
  retards: [],
  avenirCount: 0,
  avenirTotalCents: 0,
  prochaineEcheance: null,
  prochaineEcheanceJours: null,
};

describe("calculerTableauDeBord", () => {
  it("compte sans facture : état vide, aucun chiffre", () => {
    const r = calculerTableauDeBord([], AUJOURDHUI);
    expect(r.etat).toBe("vide");
    expect(r.aEncaisser).toEqual(BILAN_VIDE);
    expect(r.aPayer).toEqual(BILAN_VIDE);
  });

  it("une facture à venir : à jour, avec la prochaine échéance", () => {
    const r = calculerTableauDeBord(
      [facture({ dueDate: "2026-11-15", amountCents: 125050 })],
      AUJOURDHUI
    );
    expect(r.etat).toBe("a_jour");
    expect(r.aEncaisser.retardCount).toBe(0);
    expect(r.aEncaisser.avenirCount).toBe(1);
    expect(r.aEncaisser.avenirTotalCents).toBe(125050);
    expect(r.aEncaisser.prochaineEcheance).toBe("2026-11-15");
    expect(r.aEncaisser.prochaineEcheanceJours).toBe(14);
  });

  it("une facture qui échoit aujourd'hui n'est pas en retard", () => {
    const r = calculerTableauDeBord(
      [facture({ dueDate: "2026-11-01" })],
      AUJOURDHUI
    );
    expect(r.etat).toBe("a_jour");
    expect(r.aEncaisser.retardCount).toBe(0);
    expect(r.aEncaisser.avenirCount).toBe(1);
    expect(r.aEncaisser.prochaineEcheanceJours).toBe(0);
  });

  it("une facture en retard d'un jour déclenche l'état en retard", () => {
    const r = calculerTableauDeBord(
      [facture({ dueDate: "2026-10-31", amountCents: 5000 })],
      AUJOURDHUI
    );
    expect(r.etat).toBe("en_retard");
    expect(r.aEncaisser.retardCount).toBe(1);
    expect(r.aEncaisser.retardTotalCents).toBe(5000);
    expect(r.aEncaisser.retards[0].daysLate).toBe(1);
    expect(r.aEncaisser.avenirCount).toBe(0);
  });

  it("une facture en retard depuis plusieurs semaines", () => {
    const r = calculerTableauDeBord(
      [facture({ dueDate: "2026-10-01" })],
      AUJOURDHUI
    );
    expect(r.etat).toBe("en_retard");
    expect(r.aEncaisser.retards[0].daysLate).toBe(31);
  });

  it("une facture payée n'entre dans aucun total, même très ancienne", () => {
    const r = calculerTableauDeBord(
      [facture({ dueDate: "2026-01-01", status: "payee", amountCents: 99900 })],
      AUJOURDHUI
    );
    expect(r.etat).toBe("a_jour");
    expect(r.aEncaisser).toEqual(BILAN_VIDE);
    expect(r.aPayer).toEqual(BILAN_VIDE);
  });

  it("plusieurs factures : totaux, tri du plus en retard, prochaine échéance", () => {
    const r = calculerTableauDeBord(
      [
        facture({ dueDate: "2026-10-01", amountCents: 100000 }),
        facture({ dueDate: "2026-10-27", amountCents: 25050 }),
        facture({ dueDate: "2026-10-31", amountCents: 5000 }),
        facture({ dueDate: "2026-11-20", amountCents: 70000 }),
        facture({ dueDate: "2026-11-05", amountCents: 30000 }),
        facture({ dueDate: "2026-09-01", status: "payee", amountCents: 99999 }),
      ],
      AUJOURDHUI
    );
    expect(r.etat).toBe("en_retard");
    expect(r.aEncaisser.retardCount).toBe(3);
    expect(r.aEncaisser.retardTotalCents).toBe(130050);
    expect(r.aEncaisser.retards.map((x) => x.daysLate)).toEqual([31, 5, 1]);
    expect(r.aEncaisser.avenirCount).toBe(2);
    expect(r.aEncaisser.avenirTotalCents).toBe(100000);
    expect(r.aEncaisser.prochaineEcheance).toBe("2026-11-05");
    expect(r.aEncaisser.prochaineEcheanceJours).toBe(4);
  });

  it("factures émises et fournisseurs mélangées : calculs toujours séparés", () => {
    const r = calculerTableauDeBord(
      [
        facture({ dueDate: "2026-10-20", direction: "a_encaisser", amountCents: 200000 }),
        facture({ dueDate: "2026-11-10", direction: "a_encaisser", amountCents: 50000 }),
        facture({ dueDate: "2026-10-25", direction: "a_payer", amountCents: 80000 }),
        facture({ dueDate: "2026-11-03", direction: "a_payer", amountCents: 30000 }),
      ],
      AUJOURDHUI
    );
    expect(r.aEncaisser.retardTotalCents).toBe(200000);
    expect(r.aEncaisser.avenirTotalCents).toBe(50000);
    expect(r.aEncaisser.prochaineEcheance).toBe("2026-11-10");
    expect(r.aPayer.retardTotalCents).toBe(80000);
    expect(r.aPayer.avenirTotalCents).toBe(30000);
    expect(r.aPayer.prochaineEcheance).toBe("2026-11-03");
  });

  it("un retard fournisseur seul ne déclenche pas l'alerte d'encaissement", () => {
    const r = calculerTableauDeBord(
      [facture({ dueDate: "2026-10-25", direction: "a_payer" })],
      AUJOURDHUI
    );
    expect(r.etat).toBe("a_jour");
    expect(r.aEncaisser.retardCount).toBe(0);
    expect(r.aPayer.retardCount).toBe(1);
  });

  it("additionne les centimes sans aucune erreur d'arrondi", () => {
    const r = calculerTableauDeBord(
      [
        facture({ dueDate: "2026-11-10", amountCents: 10 }),
        facture({ dueDate: "2026-11-11", amountCents: 20 }),
      ],
      AUJOURDHUI
    );
    expect(r.aEncaisser.avenirTotalCents).toBe(30);
  });
});

describe("libelleFacturesImpayees", () => {
  it("gère le singulier et le pluriel", () => {
    expect(libelleFacturesImpayees(1)).toBe("1 facture impayée");
    expect(libelleFacturesImpayees(3)).toBe("3 factures impayées");
    expect(libelleFacturesImpayees(0)).toBe("0 facture impayée");
  });
});