import { describe, expect, it } from "vitest";
import {
  MODELES_PAR_DEFAUT,
  PALIERS_CLIENT,
  echapperHtml,
  nettoyerValeur,
  remplacerVariables,
  rendreEmail,
  texteVersHtml,
  type DonneesRelance,
  type Valeurs,
} from "./modeles";

const normaliser = (texte: string) => texte.replace(/\s/g, " ");

const VALEURS: Valeurs = {
  client: "A",
  montant: "B",
  numero: "C",
  echeance: "D",
  entreprise: "E",
};

const DONNEES: DonneesRelance = {
  client: "Dupont SARL",
  montantCents: 125050,
  numero: "F-001",
  dueDate: "2026-10-15",
  entreprise: "Plomberie Martin",
};

describe("remplacerVariables", () => {
  it("remplace toutes les variables, même répétées", () => {
    expect(
      remplacerVariables(
        "{client} / {montant} / {numero} / {echeance} / {entreprise} / {client}",
        VALEURS
      )
    ).toBe("A / B / C / D / E / A");
  });

  it("fait un seul passage : une valeur n'est jamais re-remplacée", () => {
    expect(
      remplacerVariables("{client} doit {montant}", {
        ...VALEURS,
        client: "{montant}",
        montant: "10 €",
      })
    ).toBe("{montant} doit 10 €");
  });

  it("laisse les variables inconnues telles quelles", () => {
    expect(remplacerVariables("{inconnu} {client}", VALEURS)).toBe(
      "{inconnu} A"
    );
  });
});

describe("nettoyerValeur", () => {
  it("retire les sauts de ligne", () => {
    expect(nettoyerValeur("Dupont\r\nBcc: x@y.z")).toBe("Dupont Bcc: x@y.z");
  });
});

describe("échappement HTML", () => {
  it("neutralise les caractères dangereux", () => {
    expect(echapperHtml(`<script>alert("x")</script> & 'a'`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;a&#39;"
    );
  });

  it("construit des paragraphes et des retours à la ligne", () => {
    const html = texteVersHtml("A\nB\n\nC");
    expect(html.match(/<p/g)).toHaveLength(2);
    expect(html).toContain("A<br>B");
  });
});

describe("rendreEmail", () => {
  it("remplit le modèle avec les données réelles", () => {
    const email = rendreEmail(MODELES_PAR_DEFAUT.j_plus_3, DONNEES);
    const texte = normaliser(email.text);

    expect(email.subject).toBe("Facture F-001 : un oubli peut-être ?");
    expect(texte).toContain("Bonjour Dupont SARL,");
    expect(texte).toContain("1 250,50 €");
    expect(texte).toContain("15/10/2026");
    expect(texte).toContain("Plomberie Martin");
    expect(texte).not.toMatch(/\{[a-z]+\}/);
  });

  it("échappe le HTML dans la version HTML de l'email", () => {
    const email = rendreEmail(MODELES_PAR_DEFAUT.j_plus_3, {
      ...DONNEES,
      client: "<b>Evil</b> & Co",
    });
    expect(email.html).toContain("&lt;b&gt;Evil&lt;/b&gt; &amp; Co");
    expect(email.html).not.toContain("<b>");
  });

  it("garde l'objet sur une seule ligne, même avec une valeur piégée", () => {
    const email = rendreEmail(MODELES_PAR_DEFAUT.j_plus_3, {
      ...DONNEES,
      numero: "F-1\r\nBcc: x@y.z",
    });
    expect(email.subject).not.toMatch(/[\r\n]/);
  });

  it("les quatre modèles par défaut sont complets et sans menace juridique", () => {
    for (const palier of PALIERS_CLIENT) {
      const email = rendreEmail(MODELES_PAR_DEFAUT[palier], DONNEES);
      const texte = normaliser(email.text);

      expect(email.subject.length).toBeGreaterThan(0);
      expect(email.text).not.toMatch(/\{[a-z]+\}/);
      expect(email.subject).not.toMatch(/\{[a-z]+\}/);
      expect(texte).toContain("F-001");
      expect(texte).toContain("1 250,50 €");
      expect(texte).not.toMatch(
        /pénalité|indemnité|huissier|avocat|tribunal|justice|mise en demeure/i
      );
    }
  });
});