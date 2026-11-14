import { describe, expect, it } from "vitest";
import { decoderCsv, parserCsv } from "./csv";

function lignes(texte: string) {
  const resultat = parserCsv(texte);
  if (!resultat.ok) throw new Error(resultat.message);
  return resultat.lignes.map((l) => l.cellules);
}

describe("parserCsv", () => {
  it("lit un fichier à point-virgule", () => {
    expect(lignes("Numero;Montant\nF1;100,50\nF2;20")).toEqual([
      ["Numero", "Montant"],
      ["F1", "100,50"],
      ["F2", "20"],
    ]);
  });

  it("détecte la virgule et la tabulation", () => {
    const virgule = parserCsv("A,B\n1,2");
    const tabulation = parserCsv("A\tB\n1\t2");
    expect(virgule.ok && virgule.delimiteur).toBe(",");
    expect(tabulation.ok && tabulation.delimiteur).toBe("\t");
  });

  it("gère les guillemets, les séparateurs et les retours à la ligne dans une cellule", () => {
    expect(
      lignes('Nom;Note\n"Dupont; SARL";"Il dit ""bonjour""\nsuite"')
    ).toEqual([
      ["Nom", "Note"],
      ["Dupont; SARL", 'Il dit "bonjour"\nsuite'],
    ]);
  });

  it("ignore les lignes vides en gardant les vrais numéros de ligne", () => {
    const resultat = parserCsv("A;B\n\nC;D\r\n;\nE;F");
    expect(resultat.ok).toBe(true);
    if (resultat.ok) {
      expect(resultat.lignes.map((l) => l.numero)).toEqual([1, 3, 5]);
    }
  });

  it("refuse un guillemet non refermé", () => {
    const resultat = parserCsv('A;B\n"abc;def');
    expect(resultat.ok).toBe(false);
  });
});

describe("decoderCsv", () => {
  it("lit l'UTF-8, retire le marqueur BOM et sait lire le Windows-1252 d'Excel", () => {
    expect(decoderCsv(new Uint8Array([0x43, 0xc3, 0xa9]))).toBe("Cé");
    expect(decoderCsv(new Uint8Array([0xef, 0xbb, 0xbf, 0x41]))).toBe("A");
    expect(decoderCsv(new Uint8Array([0x43, 0xe9]))).toBe("Cé");
  });
});