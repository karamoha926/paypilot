import { describe, expect, it } from "vitest";
import { adoucir, montantAnime } from "./animation";

describe("montantAnime", () => {
  it("va de 0 au montant final sans jamais le dépasser", () => {
    expect(montantAnime(125050, 0)).toBe(0);
    expect(montantAnime(125050, 1)).toBe(125050);
    expect(montantAnime(125050, 2)).toBe(125050);
    expect(montantAnime(125050, -1)).toBe(0);
    expect(montantAnime(1000, Number.NaN)).toBe(1000);
  });

  it("croît sans reculer, en centimes entiers, et démarre vite", () => {
    let precedent = -1;
    for (let i = 0; i <= 20; i += 1) {
      const valeur = montantAnime(99999, i / 20);
      expect(Number.isInteger(valeur)).toBe(true);
      expect(valeur).toBeGreaterThanOrEqual(precedent);
      precedent = valeur;
    }
    expect(montantAnime(1000, 0.5)).toBeGreaterThan(500);
    expect(adoucir(0.5)).toBeGreaterThan(0.5);
  });
});