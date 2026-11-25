import { describe, expect, it } from "vitest";
import type { ElementARelancer, ElementReprise } from "@/lib/reminders/liste";
import {
  construireRecap,
  recapNecessaire,
  type DonneesRecap,
  type ElementFournisseur,
} from "./recap";

const normaliser = (texte: string) => texte.replace(/\s/g, " ");

function relance(id: string, extra: Partial<ElementARelancer> = {}): ElementARelancer {
  return {
    reminderId: id,
    invoiceId: `f-${id}`,
    step: "j_plus_15",
    nom: `Client ${id}`,
    numero: `N-${id}`,
    montantCents: 10000,
    enRetard: true,
    libelle: "20 jours de retard",
    ...extra,
  };
}

function reprise(id: string): ElementReprise {
  return {
    reminderId: id,
    invoiceId: `f-${id}`,
    nom: `Client ${id}`,
    numero: `N-${id}`,
    montantCents: 25050,
    joursDeRetard: 50,
  };
}

function fournisseur(id: string, quand: ElementFournisseur["quand"]): ElementFournisseur {
  return {
    nom: `Fournisseur ${id}`,
    numero: `FB-${id}`,
    montantCents: 5000,
    dueDate: "2026-11-15",
    quand,
  };
}

const BASE: DonneesRecap = {
  entreprise: "Plomberie Martin",
  date: "2026-11-12",
  lien: "https://exemple.fr/",
  retardCount: 0,
  retardTotalCents: 0,
  nouvellesRelances: [],
  autresEnAttente: 0,
  reprises: [],
  fournisseurs: [],
  aVerifier: [],
};

describe("construireRecap", () => {
  it("n'envoie rien quand il n'y a rien de nouveau, même avec des retards existants", () => {
    const donnees = { ...BASE, retardCount: 3, retardTotalCents: 300000, autresEnAttente: 2 };
    expect(recapNecessaire(donnees)).toBe(false);
    expect(construireRecap(donnees)).toBeNull();
  });

  it("résume les nouvelles relances avec les chiffres réels", () => {
    const recap = construireRecap({
      ...BASE,
      retardCount: 2,
      retardTotalCents: 180000,
      nouvellesRelances: [relance("a"), relance("b")],
    })!;
    const texte = normaliser(recap.text);

    expect(recap.subject).toBe("Relances du 12/11/2026 : 2 actions à faire");
    expect(texte).toContain("Plomberie Martin");
    expect(texte).toContain("À RELANCER (2)");
    expect(texte).toContain(
      "Client a · Facture N-a · 100,00 € · 20 jours de retard (Relance ferme)"
    );
    expect(texte).toContain(
      "2 factures impayées en retard, pour 1 800,00 € à encaisser"
    );
  });

  it("gère le singulier et le pluriel", () => {
    const un = construireRecap({
      ...BASE,
      retardCount: 1,
      retardTotalCents: 10000,
      autresEnAttente: 1,
      nouvellesRelances: [relance("a")],
    })!;
    expect(un.subject).toBe("Relances du 12/11/2026 : 1 action à faire");
    expect(un.text).toContain("1 facture impayée en retard");
    expect(un.text).toContain("1 autre relance attend déjà votre validation.");

    const plusieurs = construireRecap({
      ...BASE,
      autresEnAttente: 3,
      nouvellesRelances: [relance("a")],
    })!;
    expect(plusieurs.text).toContain(
      "3 autres relances attendent déjà votre validation."
    );
  });

  it("ajoute les reprises manuelles et les rappels fournisseurs", () => {
    const recap = construireRecap({
      ...BASE,
      reprises: [reprise("r")],
      fournisseurs: [
        fournisseur("a", "aujourd_hui"),
        fournisseur("b", "dans_3_jours"),
      ],
    })!;
    const texte = normaliser(recap.text);

    expect(recap.subject).toBe("Relances du 12/11/2026 : 3 actions à faire");
    expect(texte).toContain("À REPRENDRE VOUS-MÊME (1)");
    expect(texte).toContain("50 jours de retard");
    expect(texte).toContain("À PAYER À VOS FOURNISSEURS (2)");
    expect(texte).toContain("échéance aujourd’hui (15/11/2026)");
    expect(texte).toContain("échéance dans 3 jours (15/11/2026)");
  });

  it("n'affiche pas les sections vides", () => {
    const recap = construireRecap({
      ...BASE,
      fournisseurs: [fournisseur("a", "dans_3_jours")],
    })!;
    expect(recap.text).toContain("À PAYER À VOS FOURNISSEURS (1)");
    expect(recap.text).not.toContain("À RELANCER");
    expect(recap.text).not.toContain("À REPRENDRE");
    expect(recap.text).not.toContain("En ce moment");
  });

  it("nettoie les noms et échappe le HTML", () => {
    const recap = construireRecap({
      ...BASE,
      nouvellesRelances: [relance("a", { nom: "<b>Evil</b>\r\nBcc: x" })],
    })!;
    expect(recap.html).toContain("&lt;b&gt;Evil&lt;/b&gt; Bcc: x");
    expect(recap.html).not.toContain("<b>");
    expect(recap.text).not.toContain("\r");
  });

  it("refuse un lien qui n'est pas une adresse web", () => {
    expect(() =>
      construireRecap({
        ...BASE,
        lien: "javascript:alert(1)",
        nouvellesRelances: [relance("a")],
      })
    ).toThrow();

    const recap = construireRecap({
      ...BASE,
      nouvellesRelances: [relance("a")],
    })!;
    expect(recap.html).toContain('href="https://exemple.fr/"');
  });

  it("signale les relances interrompues à vérifier manuellement", () => {
    const recap = construireRecap({
      ...BASE,
      aVerifier: [
        {
          reminderId: "r1",
          nom: "Client interrompu",
          numero: "N-INT",
          montantCents: 12345,
          libelle: "20 jours de retard",
        },
      ],
    })!;
    const texte = normaliser(recap.text);

    expect(recap.subject).toContain("1 action à faire");
    expect(texte).toContain("À VÉRIFIER MANUELLEMENT (1)");
    expect(texte).toContain("Client interrompu · Facture N-INT · 123,45 €");
    expect(recap.html).toContain("À vérifier manuellement (1)");
  });

  it("inclut le lien et la promesse de confirmation", () => {
    const recap = construireRecap({
      ...BASE,
      nouvellesRelances: [relance("a")],
    })!;
    expect(recap.text).toContain("https://exemple.fr/");
    expect(recap.text).toContain("sans votre confirmation");
  });
});