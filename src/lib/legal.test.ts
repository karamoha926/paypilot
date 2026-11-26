import { describe, expect, it } from "vitest";
import {
  PRESTATAIRES,
  champsManquants,
  type Editeur,
  type Prestataire,
} from "./legal";

const EDITEUR_COMPLET: Editeur = {
  denomination: "Jean Dupont EI",
  forme: "micro-entreprise",
  adresse: "1 rue de l'Exemple, 75000 Paris",
  siret: "00000000000000",
  email: "contact@exemple.fr",
  telephone: "0100000000",
  directeurPublication: "Jean Dupont",
  tva: "",
};

const HEBERGEUR: Prestataire = {
  cle: "h",
  nom: "Hebergeur",
  role: "Hébergement",
  hebergeur: true,
  adresse: "Adresse",
  telephone: "0200000000",
  localisation: "Paris",
};

const SERVICE: Prestataire = {
  cle: "s",
  nom: "Service",
  role: "Emails",
  hebergeur: false,
  adresse: "",
  telephone: "",
  localisation: "Union européenne",
};

describe("champsManquants", () => {
  it("signale chaque information légale manquante", () => {
    const vide: Editeur = {
      denomination: "",
      forme: " ",
      adresse: "",
      siret: "",
      email: "",
      telephone: "",
      directeurPublication: "",
      tva: "",
    };
    const manquants = champsManquants(
      vide,
      { apresCloture: "" },
      [{ ...HEBERGEUR, adresse: "", telephone: "", localisation: "" }]
    );
    expect(manquants).toContain("Éditeur : adresse");
    expect(manquants).toContain("Éditeur : forme juridique");
    expect(manquants).toContain("Éditeur : SIRET");
    expect(manquants).toContain(
      "Conservation : délai de suppression après la clôture du compte"
    );
    expect(manquants).toContain("Hébergeur Hebergeur : adresse");
    expect(manquants).toContain("Hébergeur Hebergeur : téléphone");
    expect(manquants).toContain("Prestataire Hebergeur : lieu de traitement des données");
  });

  it("ne signale rien quand tout est rempli (TVA facultative, adresse non exigée d'un simple prestataire)", () => {
    expect(
      champsManquants(EDITEUR_COMPLET, { apresCloture: "30 jours" }, [HEBERGEUR, SERVICE])
    ).toEqual([]);
  });

  it("liste les trois prestataires réellement utilisés par l'application", () => {
    const parCle = Object.fromEntries(PRESTATAIRES.map((p) => [p.cle, p]));
    expect(Object.keys(parCle).sort()).toEqual(["resend", "supabase", "vercel"]);
    expect(parCle.vercel.hebergeur).toBe(true);
    expect(parCle.supabase.hebergeur).toBe(true);
    expect(parCle.resend.hebergeur).toBe(false);
  });
});