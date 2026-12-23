import { describe, expect, it } from "vitest";
import { construireExport } from "./export";
import { validerPrenom } from "./prenom";

describe("validerPrenom", () => {
  it("accepte les prénoms courants et nettoie les espaces", () => {
    expect(validerPrenom("Thomas")).toEqual({ ok: true, valeur: "Thomas" });
    expect(validerPrenom("  jean   pierre ")).toEqual({ ok: true, valeur: "jean pierre" });
    for (const prenom of ["Jean-Pierre", "O’Brien", "Amélie", "Zoë", "Anne Sophie", "Li"]) {
      expect(validerPrenom(prenom), prenom).toEqual({ ok: true, valeur: prenom });
    }
  });

  it("accepte un champ vide : cela signifie « pas de prénom »", () => {
    expect(validerPrenom("")).toEqual({ ok: true, valeur: "" });
    expect(validerPrenom("   ")).toEqual({ ok: true, valeur: "" });
  });

  it("refuse un prénom trop long, avec des chiffres ou des symboles, ou qui n'est pas du texte", () => {
    expect(validerPrenom("a".repeat(41)).ok).toBe(false);
    expect(validerPrenom("a".repeat(40)).ok).toBe(true);
    for (const mauvais of ["Th0mas", "<b>x</b>", "Tom@s", "-Thomas", "Jean_Pierre"]) {
      expect(validerPrenom(mauvais).ok, mauvais).toBe(false);
    }
    for (const pasDuTexte of [null, undefined, 42, {}]) {
      expect(validerPrenom(pasDuTexte).ok).toBe(false);
    }
  });
});

describe("export des données", () => {
  it("contient le compte (adresse et prénom)", () => {
    const resultat = construireExport(
      {
        compte: { email: "thomas@exemple.fr", prenom: "Thomas" },
        entreprise: { name: "Dupont SARL" },
        contacts: [],
        factures: [],
        relances: [],
        modeles: [],
        verifications: [],
      },
      "2026-12-22T09:00:00Z"
    );
    expect(resultat.compte).toEqual({ email: "thomas@exemple.fr", prenom: "Thomas" });
  });
});