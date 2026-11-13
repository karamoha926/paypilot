import { describe, expect, it } from "vitest";
import { peutSupprimerFacture } from "./suppression";

describe("peutSupprimerFacture", () => {
  it("autorise la suppression sans message envoyé", () => {
    expect(peutSupprimerFacture([])).toBe(true);
    expect(peutSupprimerFacture(["a_valider", "annulee", "echec"])).toBe(true);
  });

  it("refuse la suppression dès qu'un message est parti ou en cours d'envoi", () => {
    expect(peutSupprimerFacture(["envoyee"])).toBe(false);
    expect(peutSupprimerFacture(["a_valider", "envoi_en_cours"])).toBe(false);
  });
});