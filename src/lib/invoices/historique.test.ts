import { describe, expect, it } from "vitest";
import {
  construireHistorique,
  formaterQuand,
  type FactureHistorique,
  type RelanceHistorique,
} from "./historique";

const FACTURE: FactureHistorique = {
  createdAt: "2026-10-01T09:00:00Z",
  dueDate: "2026-11-01",
  status: "a_payer",
  paidAt: null,
};

function relance(
  id: string,
  extra: Partial<RelanceHistorique> = {}
): RelanceHistorique {
  return {
    id,
    step: "j_plus_15",
    status: "envoyee",
    createdAt: "2026-11-10T08:00:00Z",
    sentAt: "2026-11-10T08:05:00Z",
    toEmail: "a@x.fr",
    isTest: false,
    errorMessage: null,
    ...extra,
  };
}

const types = (evenements: { type: string }[]) => evenements.map((e) => e.type);

describe("construireHistorique", () => {
  it("une facture non payée sans relance : échéance puis ajout", () => {
    expect(types(construireHistorique(FACTURE, []))).toEqual([
      "echeance",
      "creation",
    ]);
  });

  it("une facture payée affiche le paiement en premier", () => {
    const evenements = construireHistorique(
      { ...FACTURE, status: "payee", paidAt: "2026-11-05T10:00:00Z" },
      []
    );
    expect(types(evenements)).toEqual(["paiement", "echeance", "creation"]);
    expect(evenements[0].titre).toBe("Marquée comme payée");
  });

  it("distingue un envoi réel d'un envoi de test", () => {
    const evenements = construireHistorique(FACTURE, [
      relance("reel"),
      relance("test", { isTest: true, sentAt: "2026-11-11T08:00:00Z" }),
    ]);
    const reel = evenements.find((e) => e.cle === "relance-reel")!;
    const test = evenements.find((e) => e.cle === "relance-test")!;

    expect(reel.titre).toBe("Message envoyé · Relance ferme");
    expect(reel.detail).toBe("Envoyé à a@x.fr");
    expect(test.detail).toContain("Envoi de test");
    expect(test.detail).toContain("le client n'a rien reçu");
    expect(test.detail).toContain("a@x.fr");
  });

  it("décrit les échecs, les messages en attente, annulés, en cours et la reprise manuelle", () => {
    const evenements = construireHistorique(FACTURE, [
      relance("echec", { status: "echec", errorMessage: "Limite d'envoi atteinte." }),
      relance("attente", { status: "a_valider" }),
      relance("annule", { status: "annulee" }),
      relance("cours", { status: "envoi_en_cours" }),
      relance("verifier", { status: "a_verifier" }),
      relance("reprise", { step: "j_plus_45", status: "a_valider" }),
    ]);
    const par = (cle: string) => evenements.find((e) => e.cle === `relance-${cle}`)!;

    expect(par("echec").titre).toBe("Échec de l'envoi · Relance ferme");
    expect(par("echec").detail).toBe("Limite d'envoi atteinte.");
    expect(par("attente").titre).toBe("Message préparé · Relance ferme");
    expect(par("attente").detail).toBe("En attente de votre validation.");
    expect(par("annule").titre).toBe("Message annulé · Relance ferme");
    expect(par("annule").detail).toContain("Annulé");
    expect(par("cours").titre).toBe("Envoi en cours · Relance ferme");
    expect(par("verifier").titre).toBe(
      "À vérifier manuellement · Relance ferme"
    );
    expect(par("verifier").type).toBe("en_cours");
    expect(par("reprise").type).toBe("reprise");
    expect(par("reprise").titre).toBe("Reprise manuelle signalée");
  });

  it("classe tout du plus récent au plus ancien", () => {
    const evenements = construireHistorique(
      { ...FACTURE, status: "payee", paidAt: "2026-11-12T10:00:00Z" },
      [
        relance("a", { sentAt: "2026-11-03T08:00:00Z" }),
        relance("b", { sentAt: "2026-11-08T08:00:00Z" }),
      ]
    );
    const instants = evenements.map((e) => e.instant);
    expect(instants).toEqual([...instants].sort((x, y) => y - x));
    expect(evenements[0].type).toBe("paiement");
    expect(evenements[evenements.length - 1].type).toBe("creation");
  });
});

describe("formaterQuand", () => {
  it("affiche une simple date, ou une date avec l'heure de Paris", () => {
    const echeance = construireHistorique(FACTURE, []).find(
      (e) => e.type === "echeance"
    )!;
    expect(formaterQuand(echeance)).toBe("01/11/2026");

    const texte = formaterQuand({
      instant: Date.parse("2026-11-12T07:15:00Z"),
      avecHeure: true,
    });
    expect(texte).toContain("12/11/2026");
    expect(texte).toContain("08:15");
  });
});