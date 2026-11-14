import { describe, expect, it } from "vitest";
import type { Direction } from "@/lib/invoices/validation";
import type { LigneValide } from "./lecture";
import {
  cleFacture,
  contactsAPreparer,
  separerDoublons,
} from "./preparation";

function ligne(
  numeroLigne: number,
  direction: Direction,
  nom: string,
  numero: string,
  email: string | null = null
): LigneValide {
  return {
    ligne: numeroLigne,
    valeurs: {
      direction,
      contactName: nom,
      contactEmail: email,
      number: numero,
      amountCents: 1000,
      dueDate: "2026-12-01",
      issueDate: null,
    },
  };
}

describe("cleFacture", () => {
  it("ignore les majuscules et distingue le type de facture", () => {
    expect(cleFacture("a_encaisser", "Dupont", "F-1")).toBe(
      cleFacture("a_encaisser", "DUPONT", "f-1")
    );
    expect(cleFacture("a_encaisser", "Dupont", "F-1")).not.toBe(
      cleFacture("a_payer", "Dupont", "F-1")
    );
  });
});

describe("separerDoublons", () => {
  it("écarte les factures déjà présentes dans le compte", () => {
    const existants = new Set([cleFacture("a_encaisser", "Dupont", "F-1")]);
    const { nouvelles, doublons } = separerDoublons(
      [
        ligne(2, "a_encaisser", "DUPONT", "f-1"),
        ligne(3, "a_encaisser", "Dupont", "F-2"),
        ligne(4, "a_payer", "Dupont", "F-1"),
      ],
      existants
    );

    expect(nouvelles.map((n) => n.ligne)).toEqual([3, 4]);
    expect(doublons).toEqual([
      {
        ligne: 2,
        messages: [
          "Cette facture existe déjà dans votre compte (même client et même numéro).",
        ],
      },
    ]);
  });
});

describe("contactsAPreparer", () => {
  it("crée chaque client une seule fois, avec la dernière adresse email", () => {
    const contacts = contactsAPreparer([
      ligne(2, "a_encaisser", "Dupont", "F1", "a@x.fr"),
      ligne(3, "a_encaisser", "DUPONT", "F2", "b@x.fr"),
      ligne(4, "a_encaisser", "Dupont", "F3", null),
      ligne(5, "a_payer", "Dupont", "F4", null),
    ]);

    expect(contacts).toEqual([
      { kind: "client", name: "Dupont", email: "b@x.fr" },
      { kind: "fournisseur", name: "Dupont", email: null },
    ]);
  });
});