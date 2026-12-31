import { describe, expect, it } from "vitest";
import {
  ESSAI_JOURS,
  LIMITE_FACTURES,
  PRIX_MENSUEL_CENTS,
  SEUIL_ALERTE,
  calculerConsommation,
} from "./abonnement";

const creees = (n: number, date = "2026-12-10T10:00:00Z") =>
  Array.from({ length: n }, () => ({ createdAt: date }));

describe("calculerConsommation : le comptage", () => {
  it("compte les factures ajoutées pendant le mois, à l'heure de Paris", () => {
    const c = calculerConsommation(
      [
        { createdAt: "2026-12-10T10:00:00Z" },
        // 30/11 à 23 h 30 (heure universelle) = 1er décembre à 0 h 30 à Paris : compté.
        { createdAt: "2026-11-30T23:30:00Z" },
        // 30/11 à 22 h 00 (heure universelle) = 30 novembre à 23 h 00 à Paris : pas compté.
        { createdAt: "2026-11-30T22:00:00Z" },
        { createdAt: "2027-01-02T10:00:00Z" },
        { createdAt: "pas une date" },
      ],
      "2026-12-23"
    );
    expect(c.ajoutees).toBe(2);
    expect(c.reste).toBe(148);
  });
});

describe("calculerConsommation : les niveaux", () => {
  it("passe de ok à proche à 120, et à atteinte à 150", () => {
    const cas: [number, string, number, number][] = [
      [0, "ok", 0, 150],
      [119, "ok", 79, 31],
      [120, "proche", 80, 30],
      [149, "proche", 99, 1],
      [150, "atteinte", 100, 0],
      [151, "atteinte", 100, 0],
    ];
    for (const [n, niveau, pourcentage, reste] of cas) {
      const c = calculerConsommation(creees(n), "2026-12-23");
      expect(
        [c.ajoutees, c.niveau, c.pourcentage, c.reste],
        `${n} factures`
      ).toEqual([n, niveau, pourcentage, reste]);
    }
  });
});

describe("période et offre", () => {
  it("donne le premier et le dernier jour du mois, années bissextiles comprises", () => {
    expect(calculerConsommation([], "2026-12-23")).toMatchObject({ debut: "2026-12-01", fin: "2026-12-31" });
    expect(calculerConsommation([], "2027-02-10").fin).toBe("2027-02-28");
    expect(calculerConsommation([], "2028-02-10").fin).toBe("2028-02-29");
    expect(calculerConsommation([], "2026-04-30").fin).toBe("2026-04-30");
  });

  it("garde l'offre décidée : 24,99 EUR, 14 jours d'essai, 150 factures", () => {
    expect(PRIX_MENSUEL_CENTS).toBe(2499);
    expect(ESSAI_JOURS).toBe(14);
    expect(LIMITE_FACTURES).toBe(150);
    expect(SEUIL_ALERTE).toBeLessThan(LIMITE_FACTURES);
  });
});