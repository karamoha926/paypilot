import { describe, expect, it } from "vitest";
import {
  construireScriptTheme,
  normaliserChoix,
  resoudreTheme,
} from "./theme";

describe("normaliserChoix", () => {
  it("accepte clair et sombre, tout le reste devient automatique", () => {
    expect(normaliserChoix("clair")).toBe("clair");
    expect(normaliserChoix("sombre")).toBe("sombre");
    for (const valeur of [null, undefined, "", "auto", "dark", 3]) {
      expect(normaliserChoix(valeur)).toBe("auto");
    }
  });
});

describe("resoudreTheme", () => {
  it("respecte le choix, et suit l'appareil en mode automatique", () => {
    expect(resoudreTheme("clair", true)).toBe("light");
    expect(resoudreTheme("sombre", false)).toBe("dark");
    expect(resoudreTheme("auto", true)).toBe("dark");
    expect(resoudreTheme("auto", false)).toBe("light");
  });
});

describe("script de démarrage", () => {
  function executer(choixStocke: string | null, systemeSombre: boolean) {
    const document = { documentElement: { dataset: {} as Record<string, string> } };
    const localStorage = { getItem: () => choixStocke };
    const window = { matchMedia: () => ({ matches: systemeSombre }) };
    new Function("document", "localStorage", "window", construireScriptTheme())(
      document,
      localStorage,
      window
    );
    return document.documentElement.dataset.theme;
  }

  it("donne le même résultat que resoudreTheme dans tous les cas", () => {
    for (const stocke of [null, "clair", "sombre", "n'importe quoi"]) {
      for (const systeme of [true, false]) {
        expect(executer(stocke, systeme)).toBe(
          resoudreTheme(normaliserChoix(stocke), systeme)
        );
      }
    }
  });
});