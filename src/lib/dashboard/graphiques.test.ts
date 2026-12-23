import { describe, expect, it } from "vitest";
import {
  ajouterJours,
  ajouterMois,
  calculerSerie,
  calculerStatistiques,
  calculerToutesLesSeries,
  echelleGraphique,
} from "./encaissements";
import type { FactureSituation } from "./situation";

const AUJOURDHUI = "2026-12-21";

function paye(
  id: string,
  cents: number,
  paidAt: string,
  dueDate: string,
  p: Partial<FactureSituation> = {}
): FactureSituation {
  return {
    id,
    direction: "a_encaisser",
    status: "payee",
    numero: `F-${id}`,
    amountCents: cents,
    dueDate,
    paidAt,
    createdAt: "2026-01-01T09:00:00Z",
    contactId: "c",
    contactNom: "Client",
    contactEmail: null,
    ...p,
  };
}

const JEU: FactureSituation[] = [
  paye("p1", 10000, "2026-12-21T10:00:00Z", "2026-12-20"),
  paye("p2", 5000, "2026-12-19T09:00:00Z", "2026-12-19"),
  paye("p3", 7000, "2026-12-15T09:00:00Z", "2026-12-10"),
  paye("p4", 3000, "2026-12-14T09:00:00Z", "2026-12-14"),
  // 30/11 à 23 h 30 (heure universelle) = 1er décembre à 0 h 30 à Paris.
  paye("p5", 8000, "2026-11-30T23:30:00Z", "2026-12-01"),
  paye("p6", 2000, "2026-11-10T10:00:00Z", "2026-10-31"),
  paye("p7", 4000, "2026-06-20T10:00:00Z", "2026-06-30"),
  paye("p8", 9000, "2025-12-05T10:00:00Z", "2025-11-30"),
  // Ignorés : facture fournisseur, facture non payée, date illisible.
  paye("fo", 6000, "2026-12-21T10:00:00Z", "2026-12-20", { direction: "a_payer" }),
  paye("np", 1500, "2026-12-21T10:00:00Z", "2026-12-30", { status: "a_payer", paidAt: null }),
  paye("x", 999, "pas une date", "2026-12-20"),
];

describe("séries d'encaissements", () => {
  it("compte seulement les paiements clients, par jour puis par mois (heure de Paris)", () => {
    const s7 = calculerSerie(JEU, "7j", AUJOURDHUI);
    expect(s7.points.map((p) => p.cle)[0]).toBe("2026-12-15");
    expect(s7.points.map((p) => p.cle)[6]).toBe("2026-12-21");
    expect(s7.points.map((p) => p.cents)).toEqual([7000, 0, 0, 0, 5000, 0, 10000]);
    expect([s7.totalCents, s7.facturesCount]).toEqual([22000, 3]);

    const s30 = calculerSerie(JEU, "30j", AUJOURDHUI);
    expect(s30.points).toHaveLength(30);
    expect(s30.points[0].cle).toBe("2026-11-22");
    expect(s30.points.find((p) => p.cle === "2026-12-01")?.cents).toBe(8000);
    expect([s30.totalCents, s30.facturesCount]).toEqual([33000, 5]);

    const s6 = calculerSerie(JEU, "6m", AUJOURDHUI);
    expect(s6.points.map((p) => p.cle)).toEqual([
      "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12",
    ]);
    expect(s6.points[4].cents).toBe(2000);
    expect(s6.points[5].cents).toBe(33000);
    expect([s6.totalCents, s6.facturesCount]).toEqual([35000, 6]);

    const s12 = calculerSerie(JEU, "12m", AUJOURDHUI);
    expect(s12.points).toHaveLength(12);
    expect(s12.points[0].cle).toBe("2026-01");
    expect(s12.points[5].cents).toBe(4000);
    expect([s12.totalCents, s12.facturesCount]).toEqual([39000, 7]);
  });

  it("calcule les quatre périodes d'un coup", () => {
    const toutes = calculerToutesLesSeries(JEU, AUJOURDHUI);
    expect(Object.keys(toutes)).toEqual(["7j", "30j", "6m", "12m"]);
    expect(toutes["7j"].totalCents).toBe(22000);
    expect(calculerSerie([], "30j", AUJOURDHUI).totalCents).toBe(0);
  });
});

describe("dates et échelle", () => {
  it("ajoute des jours et des mois à travers les changements d'année", () => {
    expect(ajouterJours("2026-12-31", 1)).toBe("2027-01-01");
    expect(ajouterJours("2026-03-01", -1)).toBe("2026-02-28");
    expect(ajouterMois("2026-01", -1)).toBe("2025-12");
    expect(ajouterMois("2026-12", 1)).toBe("2027-01");
    expect(ajouterMois("2026-12", -11)).toBe("2026-01");
  });

  it("choisit une échelle ronde avec trois graduations", () => {
    expect(echelleGraphique(0)).toEqual({ maxCents: 10000, graduations: [0, 5000, 10000] });
    expect(echelleGraphique(123456)).toEqual({ maxCents: 200000, graduations: [0, 100000, 200000] });
    expect(echelleGraphique(30000)).toEqual({ maxCents: 50000, graduations: [0, 25000, 50000] });
    expect(echelleGraphique(1).maxCents).toBe(100);
    expect(echelleGraphique(250000).maxCents).toBe(250000);
  });
});

describe("calculerStatistiques", () => {
  it("mesure les paiements dans les délais et le retard moyen sur 12 mois", () => {
    const s = calculerStatistiques(JEU, AUJOURDHUI);
    expect(s.facturesPayees).toBe(7);
    expect(s.encaisseCents).toBe(39000);
    expect(s.dansLesDelais).toBe(4);
    expect(s.enRetard).toBe(3);
    expect(s.tauxDansLesDelais).toBe(57);
    expect(s.retardMoyenJours).toBe(5); // (1 + 5 + 10) / 3 = 5,33
  });

  it("ne renvoie ni pourcentage ni moyenne quand il n'y a rien à mesurer", () => {
    const s = calculerStatistiques([], AUJOURDHUI);
    expect(s).toEqual({
      facturesPayees: 0,
      encaisseCents: 0,
      dansLesDelais: 0,
      enRetard: 0,
      tauxDansLesDelais: null,
      retardMoyenJours: null,
    });
  });
});