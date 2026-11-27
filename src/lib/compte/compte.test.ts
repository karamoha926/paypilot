import { describe, expect, it } from "vitest";
import { DATE_MISE_A_JOUR } from "@/lib/legal";
import { VERSION_CONDITIONS } from "@/lib/conditions";
import { construireExport, nomFichierExport } from "./export";
import { confirmationSuppressionValide } from "./suppression";

describe("export des données", () => {
  it("contient toutes les données, leur nombre, et précise l'unité des montants", () => {
    const resultat = construireExport(
      {
        entreprise: { id: "e1", name: "Dupont SARL" },
        contacts: [{ id: "c1" }, { id: "c2" }],
        factures: [{ id: "f1", amount_cents: 125050 }],
        relances: [],
        modeles: [{ step: "j_plus_3" }],
        verifications: [{ run_date: "2026-11-12" }],
      },
      "2026-11-26T09:30:00Z"
    );

    expect(resultat.application).toBe("Paypilot");
    expect(resultat.exporte_le).toBe("2026-11-26T09:30:00Z");
    expect(resultat.remarque).toContain("centimes");
    expect(resultat.nombre).toEqual({
      contacts: 2,
      factures: 1,
      relances: 0,
      modeles_de_messages: 1,
      verifications_quotidiennes: 1,
    });
    expect(resultat.factures).toEqual([{ id: "f1", amount_cents: 125050 }]);
    expect(resultat.entreprise).toEqual({ id: "e1", name: "Dupont SARL" });
  });

  it("nomme le fichier avec la date de l'export", () => {
    expect(nomFichierExport("2026-11-26T09:30:00Z")).toBe(
      "paypilot-export-2026-11-26.json"
    );
  });
});

describe("suppression du compte", () => {
  it("n'accepte que le mot SUPPRIMER, sans tenir compte des majuscules ni des espaces", () => {
    expect(confirmationSuppressionValide("SUPPRIMER")).toBe(true);
    expect(confirmationSuppressionValide("  supprimer ")).toBe(true);
    for (const saisie of ["", "supprime", "SUPPRIMER mon compte", "oui", 42, null]) {
      expect(confirmationSuppressionValide(saisie)).toBe(false);
    }
  });
});

describe("version des conditions", () => {
  it("correspond à la date de dernière mise à jour des textes légaux", () => {
    expect(VERSION_CONDITIONS).toBe(DATE_MISE_A_JOUR);
    expect(VERSION_CONDITIONS.length).toBeGreaterThan(0);
  });
});