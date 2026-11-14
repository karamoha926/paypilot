import { describe, expect, it } from "vitest";
import {
  MAX_LIGNES,
  lireFacturesCsv,
  normaliserDate,
  normaliserEntete,
} from "./lecture";

const ENCAISSER = { directionParDefaut: "a_encaisser" as const };
const PAYER = { directionParDefaut: "a_payer" as const };
const SANS_DEFAUT = { directionParDefaut: null };

describe("lireFacturesCsv", () => {
  it("importe un fichier français (point-virgule, virgule décimale, dates JJ/MM/AAAA)", () => {
    const texte =
      "Client;Numéro;Montant TTC;Échéance;Email\n" +
      "Dupont SARL;F-001;1 250,50;15/11/2026;compta@dupont.fr\n" +
      "Martin;F-002;99,9;2026-12-01;";
    const resultat = lireFacturesCsv(texte, ENCAISSER);

    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.erreurs).toEqual([]);
    expect(resultat.valides.map((v) => v.ligne)).toEqual([2, 3]);
    expect(resultat.valides[0].valeurs).toEqual({
      direction: "a_encaisser",
      contactName: "Dupont SARL",
      contactEmail: "compta@dupont.fr",
      number: "F-001",
      amountCents: 125050,
      dueDate: "2026-11-15",
      issueDate: null,
    });
    expect(resultat.valides[1].valeurs.amountCents).toBe(9990);
    expect(resultat.valides[1].valeurs.contactEmail).toBeNull();
  });

  it("lit la colonne Type et reconnaît plusieurs écritures", () => {
    const texte =
      "Type;Nom;N°;Montant;Date d'échéance\n" +
      "à encaisser;A;1;10;01/12/2026\n" +
      "Fournisseur;B;2;20;02/12/2026\n" +
      "achat;C;3;30;03/12/2026";
    const resultat = lireFacturesCsv(texte, SANS_DEFAUT);

    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.valides.map((v) => v.valeurs.direction)).toEqual([
      "a_encaisser",
      "a_payer",
      "a_payer",
    ]);
  });

  it("signale les erreurs ligne par ligne sans bloquer les autres", () => {
    const texte =
      "Client;Numéro;Montant;Échéance\n" +
      "OK;1;10;01/12/2026\n" +
      "Sans montant;2;0;01/12/2026\n" +
      ";3;10;01/12/2026\n" +
      "Date;4;10;31/02/2026";
    const resultat = lireFacturesCsv(texte, PAYER);

    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.valides).toHaveLength(1);
    expect(resultat.erreurs.map((e) => e.ligne)).toEqual([3, 4, 5]);
    expect(resultat.erreurs[0].messages.join(" ")).toContain("Montant :");
    expect(resultat.erreurs[1].messages.join(" ")).toContain(
      "Client ou fournisseur :"
    );
    expect(resultat.erreurs[2].messages.join(" ")).toContain("Échéance :");
  });

  it("refuse les doublons dans le fichier, majuscules ignorées", () => {
    const texte =
      "Client;Numéro;Montant;Échéance\n" +
      "Dupont;F-1;10;01/12/2026\n" +
      "DUPONT;f-1;20;02/12/2026";
    const resultat = lireFacturesCsv(texte, ENCAISSER);

    expect(resultat.ok).toBe(true);
    if (!resultat.ok) return;
    expect(resultat.valides).toHaveLength(1);
    expect(resultat.erreurs).toEqual([
      {
        ligne: 3,
        messages: ["Doublon : même client et même numéro que la ligne 2."],
      },
    ]);
  });

  it("refuse un fichier dont une colonne obligatoire manque", () => {
    const resultat = lireFacturesCsv("Client;Numéro\nA;1", ENCAISSER);
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.message).toContain("Montant");
      expect(resultat.message).toContain("Échéance");
    }
  });

  it("demande le type quand le fichier n'a pas de colonne Type", () => {
    const resultat = lireFacturesCsv(
      "Client;Numéro;Montant;Échéance\nA;1;10;01/12/2026",
      SANS_DEFAUT
    );
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.message).toContain("Précisez");
    }
  });

  it("refuse un fichier vide, sans ligne de données, ou trop long", () => {
    expect(lireFacturesCsv("", ENCAISSER).ok).toBe(false);
    expect(
      lireFacturesCsv("Client;Numéro;Montant;Échéance", ENCAISSER).ok
    ).toBe(false);

    const trop =
      "Client;Numéro;Montant;Échéance\n" +
      Array.from(
        { length: MAX_LIGNES + 1 },
        (_, i) => `C${i};N${i};10;01/12/2026`
      ).join("\n");
    const resultat = lireFacturesCsv(trop, ENCAISSER);
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) {
      expect(resultat.message).toContain(String(MAX_LIGNES));
    }
  });

  it("signale les colonnes qu'il ne reconnaît pas", () => {
    const resultat = lireFacturesCsv(
      "Client;Numéro;Montant;Échéance;Commentaire\nA;1;10;01/12/2026;test",
      ENCAISSER
    );
    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(resultat.colonnesIgnorees).toEqual(["Commentaire"]);
    }
  });
});

describe("normaliserDate", () => {
  it("accepte les écritures courantes et renvoie AAAA-MM-JJ", () => {
    for (const saisie of [
      "15/11/2026",
      "15-11-2026",
      "15.11.2026",
      "15/11/26",
      "2026-11-15",
      "2026-11-15 00:00:00",
    ]) {
      expect(normaliserDate(saisie)).toBe("2026-11-15");
    }
    expect(normaliserDate("5/1/2026")).toBe("2026-01-05");
  });

  it("refuse les dates impossibles ou illisibles", () => {
    for (const saisie of ["31/02/2026", "15/13/2026", "abc", ""]) {
      expect(normaliserDate(saisie)).toBeNull();
    }
  });
});

describe("normaliserEntete", () => {
  it("retire les accents, la ponctuation et les majuscules", () => {
    expect(normaliserEntete("Échéance")).toBe("echeance");
    expect(normaliserEntete("N°")).toBe("n");
    expect(normaliserEntete("E-mail")).toBe("e mail");
    expect(normaliserEntete("  Date d’échéance ")).toBe("date d echeance");
  });
});