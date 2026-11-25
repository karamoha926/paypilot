import { describe, expect, it } from "vitest";
import { construireRecap } from "./recap";
import {
  assemblerDonneesRecap,
  type FactureRecap,
  type RelanceEnAttente,
} from "./recap-donnees";

const AUJOURDHUI = "2026-11-12";
const HIER = "2026-11-11";

/** Date d'échéance d'une facture en retard de N jours (N négatif : à venir). */
function echeance(jours: number): string {
  return new Date(Date.UTC(2026, 10, 12 - jours)).toISOString().slice(0, 10);
}

function facture(
  id: string,
  jours: number,
  extra: Partial<FactureRecap> = {}
): FactureRecap {
  return {
    id,
    direction: "a_encaisser",
    number: `N-${id}`,
    amountCents: 10000,
    dueDate: echeance(jours),
    status: "a_payer",
    contactName: `Client ${id}`,
    ...extra,
  };
}

function attente(
  id: string,
  invoiceId: string,
  step: string,
  scheduledFor: string = AUJOURDHUI,
  status = "a_valider"
): RelanceEnAttente {
  return { id, invoiceId, step, scheduledFor, status };
}

function assembler(factures: FactureRecap[], relances: RelanceEnAttente[]) {
  return assemblerDonneesRecap({
    entreprise: "Plomberie Martin",
    lien: "https://exemple.fr/",
    today: AUJOURDHUI,
    factures,
    relancesEnAttente: relances,
  });
}

describe("assemblerDonneesRecap", () => {
  it("sépare ce qui est nouveau de ce qui attend déjà", () => {
    const donnees = assembler(
      [facture("a", 20), facture("b", 40)],
      [
        attente("r1", "a", "j_plus_15"),
        attente("r2", "b", "j_plus_30", HIER),
      ]
    );
    expect(donnees.nouvellesRelances.map((r) => r.reminderId)).toEqual(["r1"]);
    expect(donnees.autresEnAttente).toBe(1);
    expect(donnees.retardCount).toBe(2);
    expect(donnees.retardTotalCents).toBe(20000);
  });

  it("rien de nouveau : le récapitulatif n'existe pas", () => {
    const donnees = assembler(
      [facture("a", 20)],
      [attente("r", "a", "j_plus_15", HIER)]
    );
    expect(donnees.nouvellesRelances).toEqual([]);
    expect(donnees.autresEnAttente).toBe(1);
    expect(construireRecap(donnees)).toBeNull();
  });

  it("ne signale que les reprises manuelles du jour", () => {
    const donnees = assembler(
      [facture("a", 50), facture("b", 60)],
      [
        attente("r1", "a", "j_plus_45"),
        attente("r2", "b", "j_plus_45", "2026-11-01"),
      ]
    );
    expect(donnees.reprises.map((r) => r.reminderId)).toEqual(["r1"]);
    expect(donnees.retardCount).toBe(2);
  });

  it("rappelle les fournisseurs à J-3 et le jour même, sans compter leurs retards", () => {
    const donnees = assembler(
      [
        facture("s1", -3, { direction: "a_payer", contactName: "Fournisseur A" }),
        facture("s2", 0, { direction: "a_payer" }),
        facture("s3", -2, { direction: "a_payer" }),
        facture("s4", 5, { direction: "a_payer" }),
        facture("s5", -3, { direction: "a_payer", status: "payee" }),
      ],
      []
    );
    expect(donnees.fournisseurs.map((f) => `${f.numero}:${f.quand}`)).toEqual([
      "N-s1:dans_3_jours",
      "N-s2:aujourd_hui",
    ]);
    expect(donnees.fournisseurs[0].nom).toBe("Fournisseur A");
    expect(donnees.retardCount).toBe(0);
  });

  it("remonte les relances a_verifier sans les compter comme nouvelles", () => {
    const donnees = assembler(
      [facture("a", 20), facture("b", 25)],
      [
        attente("r1", "a", "j_plus_15", AUJOURDHUI, "a_verifier"),
        attente("r2", "b", "j_plus_15"),
      ]
    );

    expect(donnees.aVerifier.map((r) => r.reminderId)).toEqual(["r1"]);
    expect(donnees.aVerifier[0].numero).toBe("N-a");
    expect(donnees.nouvellesRelances.map((r) => r.reminderId)).toEqual(["r2"]);
    expect(donnees.autresEnAttente).toBe(0);
    expect(construireRecap(donnees)?.text).toContain("À VÉRIFIER MANUELLEMENT (1)");
  });

  it("ignore les relances sans objet (facture payée, fournisseur, inconnue)", () => {
    const donnees = assembler(
      [
        facture("a", 20, { status: "payee" }),
        facture("s", 20, { direction: "a_payer" }),
      ],
      [
        attente("r1", "a", "j_plus_15"),
        attente("r2", "s", "j_plus_15"),
        attente("r3", "absente", "j_plus_3"),
      ]
    );
    expect(donnees.nouvellesRelances).toEqual([]);
    expect(donnees.autresEnAttente).toBe(0);
    expect(donnees.reprises).toEqual([]);
  });
});