import { describe, expect, it } from "vitest";
import { formatCents, parseEurosToCents } from "./money";

const normaliser = (texte: string) => texte.replace(/\s/g, " ");

describe("parseEurosToCents", () => {
  it("convertit une virgule ou un point décimal", () => {
    expect(parseEurosToCents("1250,50")).toBe(125050);
    expect(parseEurosToCents("1250.50")).toBe(125050);
  });

  it("accepte les espaces et le symbole euro", () => {
    expect(parseEurosToCents("1 250,50")).toBe(125050);
    expect(parseEurosToCents("10,00 €")).toBe(1000);
  });

  it("gère les montants entiers et à un seul chiffre après la virgule", () => {
    expect(parseEurosToCents("1250")).toBe(125000);
    expect(parseEurosToCents("12,5")).toBe(1250);
    expect(parseEurosToCents("0,5")).toBe(50);
  });

  it("n'a aucune erreur d'arrondi", () => {
    const somme = parseEurosToCents("0,10")! + parseEurosToCents("0,20")!;
    expect(somme).toBe(parseEurosToCents("0,30"));
  });

  it("refuse les montants invalides", () => {
    expect(parseEurosToCents("")).toBeNull();
    expect(parseEurosToCents("abc")).toBeNull();
    expect(parseEurosToCents("0")).toBeNull();
    expect(parseEurosToCents("-5")).toBeNull();
    expect(parseEurosToCents("12,345")).toBeNull();
    expect(parseEurosToCents("1.250,50")).toBeNull();
    expect(parseEurosToCents("12,")).toBeNull();
  });
});

describe("formatCents", () => {
  it("affiche un montant en euros avec deux décimales", () => {
    expect(normaliser(formatCents(125050))).toBe("1 250,50 €");
    expect(normaliser(formatCents(100))).toBe("1,00 €");
    expect(normaliser(formatCents(5))).toBe("0,05 €");
    expect(normaliser(formatCents(0))).toBe("0,00 €");
  });
});