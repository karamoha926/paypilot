import { describe, expect, it } from "vitest";
import { formatDateFr, libelleEcheance } from "./affichage";

describe("formatDateFr", () => {
  it("écrit la date en jour/mois/année", () => {
    expect(formatDateFr("2026-11-01")).toBe("01/11/2026");
    expect(formatDateFr("2027-01-31")).toBe("31/01/2027");
  });
});

describe("libelleEcheance", () => {
  it("indique le retard avec le bon pluriel", () => {
    expect(libelleEcheance({ state: "en_retard", daysLate: 1 })).toBe(
      "1 jour de retard"
    );
    expect(libelleEcheance({ state: "en_retard", daysLate: 3 })).toBe(
      "3 jours de retard"
    );
  });

  it("indique l'échéance à venir", () => {
    expect(libelleEcheance({ state: "a_venir", daysUntilDue: 0 })).toBe(
      "Aujourd'hui"
    );
    expect(libelleEcheance({ state: "a_venir", daysUntilDue: 1 })).toBe(
      "Demain"
    );
    expect(libelleEcheance({ state: "a_venir", daysUntilDue: 5 })).toBe(
      "Dans 5 jours"
    );
  });

  it("indique une facture payée", () => {
    expect(libelleEcheance({ state: "payee" })).toBe("Payée");
  });
});