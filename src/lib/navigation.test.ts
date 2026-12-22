import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ELEMENTS_NAVIGATION,
  ONGLETS_MOBILE,
  cleActive,
  elementsVisibles,
  indiceOnglet,
  initiales,
  navigationVisible,
  ongletActif,
} from "./navigation";

describe("cleActive : la rubrique de la barre latérale", () => {
  it("reconnaît chaque rubrique et ses sous-pages", () => {
    const attendu: [string, string | null][] = [
      ["/", "tableau"],
      ["/factures", "factures"],
      ["/factures/nouvelle", "factures"],
      ["/factures/payees", "factures"],
      ["/factures/relance", "factures"],
      ["/clients", "clients"],
      ["/relances", "relances"],
      ["/fournisseurs", "fournisseurs"],
      ["/statistiques", "statistiques"],
      ["/notifications", "notifications"],
      ["/abonnement", "abonnement"],
      ["/parametres", "parametres"],
      ["/parametres/compte", "parametres"],
      ["/parametres/relances", "parametres"],
      ["/aide", "aide"],
      ["/connexion", null],
      ["/facturesx", null],
      ["/autre", null],
    ];
    for (const [chemin, cle] of attendu) {
      expect(cleActive(chemin), chemin).toBe(cle);
    }
  });
});

describe("navigationVisible", () => {
  it("s'affiche dans l'application, jamais ailleurs", () => {
    for (const chemin of ["/", "/factures/nouvelle", "/parametres/compte", "/aide", "/clients"]) {
      expect(navigationVisible(chemin), chemin).toBe(true);
    }
    for (const chemin of [
      "/connexion",
      "/inscription",
      "/auth/callback",
      "/mentions-legales",
      "/confidentialite",
      "/conditions",
      "/compte-supprime",
      "/autre",
    ]) {
      expect(navigationVisible(chemin), chemin).toBe(false);
    }
  });
});

describe("barre du bas (téléphone)", () => {
  it("souligne le bon onglet, et aucun sur les pages sans onglet", () => {
    expect(ongletActif("/")).toBe("accueil");
    for (const chemin of ["/factures", "/factures/payees", "/factures/modifier", "/factures/relance", "/factures/import"]) {
      expect(ongletActif(chemin), chemin).toBe("factures");
    }
    expect(ongletActif("/factures/nouvelle")).toBe("ajouter");
    for (const chemin of ["/parametres", "/parametres/relances", "/parametres/compte", "/aide"]) {
      expect(ongletActif(chemin), chemin).toBe("reglages");
    }
    for (const chemin of ["/connexion", "/clients", "/facturesx"]) {
      expect(ongletActif(chemin), chemin).toBeNull();
    }
    expect(ONGLETS_MOBILE.map((o) => indiceOnglet(o.id))).toEqual([0, 1, 2, 3]);
  });
});

describe("rubriques de la barre latérale", () => {
  it("sont les dix demandées, dans l'ordre, en deux groupes", () => {
    expect(ELEMENTS_NAVIGATION.map((e) => e.libelle)).toEqual([
      "Tableau de bord",
      "Factures",
      "Clients",
      "Relances",
      "Fournisseurs",
      "Statistiques",
      "Notifications",
      "Abonnement",
      "Paramètres",
      "Aide et assistance",
    ]);
    expect(ELEMENTS_NAVIGATION.slice(0, 6).every((e) => e.groupe === "principal")).toBe(true);
    expect(ELEMENTS_NAVIGATION.slice(6).every((e) => e.groupe === "compte")).toBe(true);
    expect(new Set(ELEMENTS_NAVIGATION.map((e) => e.cle)).size).toBe(10);
    expect(new Set(ELEMENTS_NAVIGATION.map((e) => e.href)).size).toBe(10);
  });

  it("peuvent masquer celles qui ne sont pas encore construites", () => {
    expect(elementsVisibles(false)).toHaveLength(10);
    const disponibles = elementsVisibles(true);
    expect(disponibles.length).toBeGreaterThan(0);
    expect(disponibles.every((e) => e.disponible)).toBe(true);
  });
});

describe("liens et pages réelles", () => {
  const racine = process.cwd();
  const cheminPage = (href: string) =>
    href === "/"
      ? join(racine, "src", "app", "page.tsx")
      : join(racine, "src", "app", ...href.split("/").filter(Boolean), "page.tsx");

  it("une rubrique est « disponible » si, et seulement si, sa page existe", () => {
    for (const e of ELEMENTS_NAVIGATION) {
      expect(existsSync(cheminPage(e.href)), `${e.libelle} (disponible : ${e.disponible})`).toBe(
        e.disponible
      );
    }
  });

  it("chaque onglet du téléphone mène à une vraie page", () => {
    for (const o of ONGLETS_MOBILE) {
      expect(existsSync(cheminPage(o.href)), o.libelle).toBe(true);
    }
  });
});

describe("initiales", () => {
  it("prend celle du prénom, sinon celles de l'entreprise", () => {
    expect(initiales("thomas", "Plomberie Martin")).toBe("T");
    expect(initiales(null, "Plomberie Martin")).toBe("PM");
    expect(initiales(null, "Paypilot")).toBe("P");
    expect(initiales("  ", "Dupont-Durand SARL")).toBe("DD");
    expect(initiales(null, "   ")).toBe("?");
  });
});