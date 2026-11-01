import { describe, expect, it } from "vitest";
import {
  isValidIsoDate,
  validateInvoiceInput,
  type InvoiceErrors,
} from "./validation";

const valide = {
  direction: "a_encaisser",
  contactName: "  Dupont SARL ",
  contactEmail: "compta@dupont.fr",
  number: " F-2026-001 ",
  amount: "1 250,50",
  dueDate: "2026-11-15",
  issueDate: "2026-10-15",
};

function erreurs(brut: Record<string, unknown>): InvoiceErrors {
  const resultat = validateInvoiceInput(brut);
  return resultat.ok ? {} : resultat.errors;
}

describe("isValidIsoDate", () => {
  it("accepte les vraies dates, y compris le 29 février d'une année bissextile", () => {
    expect(isValidIsoDate("2026-11-15")).toBe(true);
    expect(isValidIsoDate("2028-02-29")).toBe(true);
  });

  it("refuse les dates impossibles ou mal écrites", () => {
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("15/11/2026")).toBe(false);
    expect(isValidIsoDate("2026-1-5")).toBe(false);
    expect(isValidIsoDate("")).toBe(false);
    expect(isValidIsoDate("1999-12-31")).toBe(false);
  });
});

describe("validateInvoiceInput", () => {
  it("accepte une facture complète et nettoie les espaces", () => {
    expect(validateInvoiceInput(valide)).toEqual({
      ok: true,
      value: {
        direction: "a_encaisser",
        contactName: "Dupont SARL",
        contactEmail: "compta@dupont.fr",
        number: "F-2026-001",
        amountCents: 125050,
        dueDate: "2026-11-15",
        issueDate: "2026-10-15",
      },
    });
  });

  it("accepte une facture sans email ni date d'émission", () => {
    expect(
      validateInvoiceInput({
        direction: "a_payer",
        contactName: "Fournisseur X",
        number: "123",
        amount: "99.9",
        dueDate: "2026-11-15",
      })
    ).toEqual({
      ok: true,
      value: {
        direction: "a_payer",
        contactName: "Fournisseur X",
        contactEmail: null,
        number: "123",
        amountCents: 9990,
        dueDate: "2026-11-15",
        issueDate: null,
      },
    });
  });

  it("refuse un sens inconnu", () => {
    expect(erreurs({ ...valide, direction: "autre" }).direction).toBeDefined();
    expect(erreurs({ ...valide, direction: "" }).direction).toBeDefined();
  });

  it("refuse un nom de contact vide ou trop long", () => {
    expect(erreurs({ ...valide, contactName: "" }).contactName).toBeDefined();
    expect(
      erreurs({ ...valide, contactName: "x".repeat(201) }).contactName
    ).toBeDefined();
  });

  it("refuse un numéro de facture vide ou trop long", () => {
    expect(erreurs({ ...valide, number: "   " }).number).toBeDefined();
    expect(erreurs({ ...valide, number: "A".repeat(101) }).number).toBeDefined();
  });

  it("refuse les montants invalides", () => {
    for (const amount of ["", "0", "-5", "abc", "12,345"]) {
      expect(erreurs({ ...valide, amount }).amount).toBeDefined();
    }
  });

  it("refuse une échéance absente ou impossible", () => {
    expect(erreurs({ ...valide, dueDate: "" }).dueDate).toBeDefined();
    expect(erreurs({ ...valide, dueDate: "2026-02-30" }).dueDate).toBeDefined();
  });

  it("refuse une émission postérieure à l'échéance, mais accepte le même jour", () => {
    expect(
      erreurs({ ...valide, issueDate: "2026-12-01" }).issueDate
    ).toBeDefined();
    expect(
      erreurs({ ...valide, issueDate: "2026-11-15" }).issueDate
    ).toBeUndefined();
  });

  it("refuse un email invalide mais accepte l'absence d'email", () => {
    expect(
      erreurs({ ...valide, contactEmail: "pas-un-email" }).contactEmail
    ).toBeDefined();
    expect(erreurs({ ...valide, contactEmail: "" }).contactEmail).toBeUndefined();
  });

  it("renvoie toutes les erreurs en une seule fois", () => {
    const resultat = validateInvoiceInput({});
    expect(resultat.ok).toBe(false);
    const e = erreurs({});
    expect(e.direction).toBeDefined();
    expect(e.contactName).toBeDefined();
    expect(e.number).toBeDefined();
    expect(e.amount).toBeDefined();
    expect(e.dueDate).toBeDefined();
    expect(e.contactEmail).toBeUndefined();
    expect(e.issueDate).toBeUndefined();
  });

  it("refuse les valeurs qui ne sont pas du texte", () => {
    const e = erreurs({
      ...valide,
      number: 42,
      contactName: null,
      amount: undefined,
    });
    expect(e.number).toBeDefined();
    expect(e.contactName).toBeDefined();
    expect(e.amount).toBeDefined();
  });
});