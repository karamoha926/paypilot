import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { DESCRIPTION, NOM_PARTIES, NOM_PRODUIT, SLOGAN } from "./marque";

describe("identité du produit", () => {
  it("le nom est cohérent et assez court pour l'écran d'accueil du téléphone", () => {
    expect(NOM_PRODUIT).toBe("Paypilot");
    expect(NOM_PARTIES.join("")).toBe(NOM_PRODUIT);
    expect(NOM_PRODUIT.length).toBeLessThanOrEqual(12);
    expect(SLOGAN.length).toBeGreaterThan(0);
    expect(DESCRIPTION.length).toBeGreaterThan(0);
  });

  it("le manifeste de l'application utilise ce nom", () => {
    const m = manifest();
    expect(m.short_name).toBe(NOM_PRODUIT);
    expect(m.name).toContain(NOM_PRODUIT);
    expect(m.description).toBe(DESCRIPTION);
  });
});