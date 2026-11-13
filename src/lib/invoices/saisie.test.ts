import { describe, expect, it } from "vitest";
import { parseEurosToCents } from "@/lib/money";
import { formatCentsPourSaisie } from "./saisie";

describe("formatCentsPourSaisie", () => {
  it("écrit un montant en euros avec une virgule et deux décimales", () => {
    expect(formatCentsPourSaisie(125050)).toBe("1250,50");
    expect(formatCentsPourSaisie(100)).toBe("1,00");
    expect(formatCentsPourSaisie(5)).toBe("0,05");
    expect(formatCentsPourSaisie(99)).toBe("0,99");
    expect(formatCentsPourSaisie(1000000)).toBe("10000,00");
  });

  it("est l'inverse exact de la conversion de saisie", () => {
    for (const cents of [1, 5, 99, 100, 125050, 999999999]) {
      expect(parseEurosToCents(formatCentsPourSaisie(cents))).toBe(cents);
    }
  });
});