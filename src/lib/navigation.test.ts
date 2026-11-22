import { describe, expect, it } from "vitest";
import { navigationVisible, ongletActif } from "./navigation";

describe("ongletActif", () => {
  it("associe chaque page de l'application à son onglet", () => {
    expect(ongletActif("/")).toBe("accueil");
    for (const chemin of [
      "/factures",
      "/factures/payees",
      "/factures/modifier",
      "/factures/relance",
      "/factures/import",
    ]) {
      expect(ongletActif(chemin)).toBe("factures");
    }
    expect(ongletActif("/factures/nouvelle")).toBe("ajouter");
    expect(ongletActif("/parametres/relances")).toBe("reglages");
  });

  it("ne connaît pas les autres pages", () => {
    expect(ongletActif("/connexion")).toBeNull();
    expect(ongletActif("/autre")).toBeNull();
    expect(ongletActif("/facturesx")).toBeNull();
  });
});

describe("navigationVisible", () => {
  it("est masquée sur les pages de connexion et d'inscription", () => {
    for (const chemin of ["/connexion", "/inscription", "/auth/callback"]) {
      expect(navigationVisible(chemin, true)).toBe(false);
    }
  });

  it("sur l'accueil, n'apparaît que pour une personne connectée", () => {
    expect(navigationVisible("/", true)).toBe(true);
    expect(navigationVisible("/", false)).toBe(false);
  });

  it("apparaît sur les pages de l'application, et pas sur les pages inconnues", () => {
    expect(navigationVisible("/factures", false)).toBe(true);
    expect(navigationVisible("/factures/nouvelle", false)).toBe(true);
    expect(navigationVisible("/parametres/relances", false)).toBe(true);
    expect(navigationVisible("/autre", true)).toBe(false);
  });
});