import { describe, expect, it } from "vitest";
import { MODELES_PAR_DEFAUT } from "./modeles";
import {
  modeleEffectif,
  paliersActifsDepuis,
  validerModele,
  variablesInconnues,
} from "./personnalisation";

describe("variablesInconnues", () => {
  it("repère les variables mal écrites, sans doublon", () => {
    expect(variablesInconnues("Bonjour {client}, {montnat} {x_y} {montnat}")).toEqual([
      "{montnat}",
      "{x_y}",
    ]);
    expect(variablesInconnues("{ client }")).toEqual(["{ client }"]);
  });

  it("accepte les variables connues et le texte sans accolades", () => {
    expect(
      variablesInconnues("{client} {montant} {numero} {echeance} {entreprise}")
    ).toEqual([]);
    expect(variablesInconnues("Aucune variable ici.")).toEqual([]);
  });
});

describe("validerModele", () => {
  it("accepte un modèle correct, retire les espaces et normalise les retours à la ligne", () => {
    const resultat = validerModele({
      subject: "  Facture {numero}  ",
      body: "Bonjour {client},\r\n\r\nMerci.\r\n{entreprise}  ",
    });
    expect(resultat).toEqual({
      ok: true,
      value: {
        subject: "Facture {numero}",
        body: "Bonjour {client},\n\nMerci.\n{entreprise}",
      },
    });
  });

  it("refuse un objet vide, trop long ou sur plusieurs lignes", () => {
    const corps = "Bonjour";
    for (const subject of ["", "   ", "x".repeat(301), "Ligne 1\nLigne 2"]) {
      const resultat = validerModele({ subject, body: corps });
      expect(resultat.ok).toBe(false);
      if (!resultat.ok) expect(resultat.errors.subject).toBeDefined();
    }
  });

  it("refuse un texte vide ou trop long", () => {
    for (const body of ["", "  \n ", "x".repeat(10001)]) {
      const resultat = validerModele({ subject: "Objet", body });
      expect(resultat.ok).toBe(false);
      if (!resultat.ok) expect(resultat.errors.body).toBeDefined();
    }
  });

  it("refuse une variable inconnue et liste les variables possibles", () => {
    const resultat = validerModele({
      subject: "Facture {numro}",
      body: "Montant : {montnat}",
    });
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.errors.subject).toContain("{numro}");
      expect(resultat.errors.subject).toContain("{numero}");
      expect(resultat.errors.body).toContain("{montnat}");
    }
  });
});

describe("modeleEffectif", () => {
  it("utilise le modèle par défaut sans réglage, actif et non personnalisé", () => {
    expect(modeleEffectif("j_plus_15", [])).toEqual({
      modele: MODELES_PAR_DEFAUT.j_plus_15,
      actif: true,
      personnalise: false,
    });
  });

  it("utilise le texte de l'entreprise, son état et signale la personnalisation", () => {
    const perso = modeleEffectif("j_plus_3", [
      { step: "j_plus_3", subject: "Mon objet", body: "Mon texte", enabled: false },
    ]);
    expect(perso).toEqual({
      modele: { subject: "Mon objet", body: "Mon texte" },
      actif: false,
      personnalise: true,
    });

    const copieDuDefaut = modeleEffectif("j_plus_3", [
      { step: "j_plus_3", ...MODELES_PAR_DEFAUT.j_plus_3, enabled: true },
    ]);
    expect(copieDuDefaut.personnalise).toBe(false);
  });
});

describe("paliersActifsDepuis", () => {
  it("garde tous les paliers sauf ceux qui sont désactivés", () => {
    expect([...paliersActifsDepuis([])].sort()).toEqual([
      "j_moins_3",
      "j_plus_15",
      "j_plus_3",
      "j_plus_30",
    ]);
    expect([...paliersActifsDepuis(["j_plus_15", "j_plus_45", "autre"])].sort()).toEqual([
      "j_moins_3",
      "j_plus_3",
      "j_plus_30",
    ]);
  });
});