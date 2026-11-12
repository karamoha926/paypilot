import { describe, expect, it } from "vitest";
import {
  construireListes,
  type FactureBrute,
  type LigneRelanceBrute,
} from "./liste";

const AUJOURDHUI = "2026-11-12";

/** Date d'échéance d'une facture en retard de N jours (N négatif : à venir). */
function echeance(jours: number): string {
  return new Date(Date.UTC(2026, 10, 12 - jours)).toISOString().slice(0, 10);
}

function ligne(
  id: string,
  step: string,
  jours: number,
  extra: Partial<FactureBrute> = {}
): LigneRelanceBrute {
  return {
    id,
    step,
    facture: {
      id: `f-${id}`,
      number: `N-${id}`,
      amountCents: 10000,
      dueDate: echeance(jours),
      status: "a_payer",
      direction: "a_encaisser",
      contactName: `Client ${id}`,
      ...extra,
    },
  };
}

describe("construireListes", () => {
  it("renvoie deux listes vides sans relance", () => {
    expect(construireListes([], AUJOURDHUI)).toEqual({
      aRelancer: [],
      reprises: [],
    });
  });

  it("affiche une relance en attente avec son retard", () => {
    const { aRelancer } = construireListes(
      [ligne("a", "j_plus_15", 20)],
      AUJOURDHUI
    );
    expect(aRelancer).toEqual([
      {
        reminderId: "a",
        invoiceId: "f-a",
        step: "j_plus_15",
        nom: "Client a",
        numero: "N-a",
        montantCents: 10000,
        enRetard: true,
        libelle: "20 jours de retard",
      },
    ]);
  });

  it("affiche un rappel avant l'échéance sans le marquer en retard", () => {
    const { aRelancer } = construireListes(
      [ligne("b", "j_moins_3", -3)],
      AUJOURDHUI
    );
    expect(aRelancer[0].enRetard).toBe(false);
    expect(aRelancer[0].libelle).toBe("Dans 3 jours");
  });

  it("ignore une facture payée, une facture fournisseur et une ligne sans facture", () => {
    const lignes: LigneRelanceBrute[] = [
      ligne("p", "j_plus_15", 20, { status: "payee" }),
      ligne("s", "j_plus_15", 20, { direction: "a_payer" }),
      { id: "x", step: "j_plus_3", facture: null },
    ];
    expect(construireListes(lignes, AUJOURDHUI)).toEqual({
      aRelancer: [],
      reprises: [],
    });
  });

  it("ignore un palier inconnu", () => {
    expect(
      construireListes([ligne("z", "j_plus_99", 20)], AUJOURDHUI)
    ).toEqual({ aRelancer: [], reprises: [] });
  });

  it("sépare les reprises manuelles à 45 jours de retard", () => {
    const resultat = construireListes([ligne("r", "j_plus_45", 50)], AUJOURDHUI);
    expect(resultat.aRelancer).toEqual([]);
    expect(resultat.reprises).toEqual([
      {
        reminderId: "r",
        invoiceId: "f-r",
        nom: "Client r",
        numero: "N-r",
        montantCents: 10000,
        joursDeRetard: 50,
      },
    ]);
  });

  it("classe les plus en retard en premier", () => {
    const { aRelancer } = construireListes(
      [
        ligne("a", "j_plus_3", 5),
        ligne("b", "j_plus_30", 35),
        ligne("c", "j_moins_3", -3),
      ],
      AUJOURDHUI
    );
    expect(aRelancer.map((r) => r.reminderId)).toEqual(["b", "a", "c"]);
  });
});