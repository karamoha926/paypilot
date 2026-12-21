import { describe, expect, it } from "vitest";
import {
  DEMO,
  DEMO_TOTAL_CENTS,
  ETAPES,
  FAQ,
  FONCTIONNALITES,
  HERO,
  ID,
  NAV_LIENS,
  PLANS,
  PRIX_PREVU,
  TITRE_COMPLET,
  ctaPrincipal,
  tousLesTextes,
} from "./offre";

describe("navigation de la page d'accueil", () => {
  it("propose Accueil, Fonctionnalités, Tarifs et FAQ, vers des sections qui existent", () => {
    expect(NAV_LIENS.map((l) => l.libelle)).toEqual([
      "Accueil",
      "Fonctionnalités",
      "Tarifs",
      "FAQ",
    ]);
    const ids = Object.values(ID) as string[];
    for (const lien of NAV_LIENS) {
      expect(lien.href.startsWith("#")).toBe(true);
      expect(ids).toContain(lien.href.slice(1));
    }
  });
});

describe("ctaPrincipal", () => {
  it("mène à l'inscription, ou à une demande d'accès par email", () => {
    const inscription = ctaPrincipal("inscription", "");
    expect(inscription.href).toBe("/inscription");
    expect(inscription.libelle).toBe("Commencer gratuitement");

    const invitation = ctaPrincipal("invitation", "contact@exemple.fr");
    expect(invitation.href.startsWith("mailto:contact@exemple.fr?subject=")).toBe(true);
    expect(invitation.libelle).toBe("Demander un accès gratuit");

    expect(ctaPrincipal("invitation", "  ").href).toBe("#tarifs");
  });
});

describe("contenu de la page d'accueil", () => {
  it("reprend exactement le titre et la description voulus", () => {
    expect(TITRE_COMPLET).toBe(
      "Ne perdez plus de temps à courir après vos paiements."
    );
    expect(HERO.sousTitre).toBe(
      "Paypilot surveille vos factures, détecte les retards de paiement et prépare automatiquement vos relances. Vous gardez le contrôle sur chaque envoi."
    );
  });

  it("est complet et sans doublon", () => {
    expect(FONCTIONNALITES).toHaveLength(9);
    expect(new Set(FONCTIONNALITES.map((f) => f.titre)).size).toBe(9);
    expect(ETAPES.map((e) => e.numero)).toEqual([1, 2, 3]);
    expect(FAQ.length).toBeGreaterThanOrEqual(8);
    expect(new Set(FAQ.map((f) => f.question)).size).toBe(FAQ.length);
    for (const f of FAQ) expect(f.reponse.length).toBeGreaterThan(20);
    expect(PLANS[0].prix).toBe("0 €");
    expect(PLANS[0].disponible).toBe(true);
    expect(PLANS[1].prix).toBe(PRIX_PREVU.montant);
    expect(PLANS[1].disponible).toBe(false);
  });

  it("a une démonstration cohérente", () => {
    expect(DEMO.factures).toHaveLength(3);
    expect(DEMO.factures.reduce((s, f) => s + f.montantCents, 0)).toBe(DEMO_TOTAL_CENTS);
    expect(DEMO_TOTAL_CENTS).toBe(425000);
  });

  it("ne promet rien que le produit ne fait pas", () => {
    const textes = tousLesTextes();
    const interdits =
      /hébergé en France|garanti|des milliers|certifié|conforme au RGPD|100 ?%|leader/i;
    for (const texte of textes) expect(texte).not.toMatch(interdits);

    // L'intelligence artificielle n'est mentionnée que pour dire qu'on n'en utilise pas.
    // Seules les affirmations comptent : une question n'affirme rien.
    const ia = textes.filter(
      (t) => /intelligence artificielle/i.test(t) && !t.trim().endsWith("?")
    );
    expect(ia.length).toBeGreaterThan(0);
    for (const texte of ia) expect(texte).toMatch(/\b(aucune|non)\b/i);
  });
});