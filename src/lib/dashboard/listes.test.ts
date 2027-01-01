import { describe, expect, it } from "vitest";
import { construireContacts, totauxContacts } from "./contacts";
import { construireHistorique, type LigneHistoriqueBrute } from "./relances";
import type { FactureSituation } from "./situation";

const AUJOURDHUI = "2026-12-21";

function f(id: string, p: Partial<FactureSituation>): FactureSituation {
  return {
    id,
    direction: "a_encaisser",
    status: "a_payer",
    numero: `F-${id}`,
    amountCents: 1000,
    dueDate: "2027-03-01",
    paidAt: null,
    createdAt: "2026-11-01T09:00:00Z",
    contactId: "c0",
    contactNom: "Contact",
    contactEmail: null,
    ...p,
  };
}

const FACTURES: FactureSituation[] = [
  f("a1", { contactId: "c1", contactNom: "Alpha", contactEmail: "alpha@exemple.fr", amountCents: 100000, dueDate: "2026-12-01" }),
  f("a2", { contactId: "c1", contactNom: "Alpha", amountCents: 5000, dueDate: "2027-01-15" }),
  f("a3", { contactId: "c1", contactNom: "Alpha", amountCents: 7000, status: "payee", paidAt: "2026-12-03T08:00:00Z", dueDate: "2026-11-20" }),
  f("b1", { contactId: "c2", contactNom: "Beta", amountCents: 3000, dueDate: "2026-12-10" }),
  f("s1", { direction: "a_payer", contactId: "s1", contactNom: "Fourn", amountCents: 4000, dueDate: "2026-12-18" }),
];

describe("construireContacts", () => {
  it("sépare les clients des fournisseurs et classe les plus en retard en premier", () => {
    const clients = construireContacts(FACTURES, "a_encaisser", AUJOURDHUI);
    expect(clients.map((c) => c.nom)).toEqual(["Alpha", "Beta"]);
    expect(clients[0]).toMatchObject({
      email: "alpha@exemple.fr",
      facturesCount: 3,
      impayeesCount: 2,
      impayeesCents: 105000,
      retardCount: 1,
      retardCents: 100000,
      joursRetardMax: 20,
      payeesCount: 1,
      payeesCents: 7000,
    });
    expect(clients[1].email).toBeNull();

    const fournisseurs = construireContacts(FACTURES, "a_payer", AUJOURDHUI);
    expect(fournisseurs.map((c) => c.nom)).toEqual(["Fourn"]);
    expect(fournisseurs[0].retardCents).toBe(4000);

    expect(totauxContacts(clients)).toEqual({ nombre: 2, impayeesCents: 108000, retardCents: 103000 });
  });
});

function ligne(id: string, p: Partial<LigneHistoriqueBrute>): LigneHistoriqueBrute {
  return {
    id,
    step: "j_plus_15",
    status: "a_valider",
    scheduledFor: "2026-12-21",
    sentAt: null,
    createdAt: "2026-12-20T06:00:00Z",
    toEmail: null,
    subject: null,
    isTest: false,
    errorMessage: null,
    factureId: "f",
    numero: "F-1",
    montantCents: 1000,
    contactNom: "Alpha",
    ...p,
  };
}

describe("construireHistorique", () => {
  it("range les relances par état, chaque groupe dans le bon ordre", () => {
    const h = construireHistorique([
      ligne("v1", { scheduledFor: "2026-12-22" }),
      ligne("v2", { scheduledFor: "2026-12-21" }),
      ligne("e1", { status: "envoyee", sentAt: "2026-12-20T09:00:00Z" }),
      ligne("e2", { status: "envoyee", sentAt: "2026-12-19T09:00:00Z", isTest: true }),
      ligne("x1", { status: "echec", errorMessage: "Refusé" }),
      ligne("n1", { status: "annulee" }),
      ligne("c1", { status: "envoi_en_cours" }),
      ligne("av1", {
        status: "a_verifier",
        createdAt: "2026-12-20T10:00:00Z",
        errorMessage: "Envoi interrompu : vérifiez l'historique avant tout renvoi.",
      }),
      ligne("r1", { step: "j_plus_45", status: "annulee", contactNom: null }),
    ]);
    expect(h.aValider.map((e) => e.id)).toEqual(["v2", "v1"]);
    expect(h.envoyees.map((e) => e.id)).toEqual(["e1", "e2"]);
    expect(h.envoyees[1].test).toBe(true);
    expect(h.echecs.map((e) => e.id)).toEqual(["x1"]);
    expect(h.enCours.map((e) => e.id)).toEqual(["c1"]);
    expect(h.aVerifier.map((e) => e.id)).toEqual(["av1"]);
    expect(h.aVerifier[0].erreur).toContain("vérifiez");
    expect(h.annulees).toHaveLength(2);
    expect(h.total).toBe(9);
    const reprise = h.annulees.find((e) => e.id === "r1");
    expect(reprise?.palier).toBe("Reprise à 45 jours");
    expect(reprise?.nom).toBe("Contact inconnu");
  });
});