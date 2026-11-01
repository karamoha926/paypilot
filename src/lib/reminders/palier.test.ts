import { describe, expect, it } from "vitest";
import { palierSuggere } from "./palier";

describe("palierSuggere", () => {
  it("ne propose rien pour une facture payée", () => {
    expect(palierSuggere({ state: "payee" })).toBeNull();
  });

  it("avant l'échéance : seulement dans les 3 derniers jours", () => {
    expect(palierSuggere({ state: "a_venir", daysUntilDue: 3 })).toBe("j_moins_3");
    expect(palierSuggere({ state: "a_venir", daysUntilDue: 0 })).toBe("j_moins_3");
    expect(palierSuggere({ state: "a_venir", daysUntilDue: 4 })).toBeNull();
  });

  it("après l'échéance : le ton monte avec le retard", () => {
    expect(palierSuggere({ state: "en_retard", daysLate: 1 })).toBe("j_plus_3");
    expect(palierSuggere({ state: "en_retard", daysLate: 14 })).toBe("j_plus_3");
    expect(palierSuggere({ state: "en_retard", daysLate: 15 })).toBe("j_plus_15");
    expect(palierSuggere({ state: "en_retard", daysLate: 29 })).toBe("j_plus_15");
    expect(palierSuggere({ state: "en_retard", daysLate: 30 })).toBe("j_plus_30");
    expect(palierSuggere({ state: "en_retard", daysLate: 60 })).toBe("j_plus_30");
  });
});