import { describe, expect, it } from "vitest";
import { MESSAGES_URL, messagePourCode } from "./messages-url";

describe("messagePourCode", () => {
  it("ne renvoie que les messages prévus, jamais un texte venu de l'adresse", () => {
    expect(messagePourCode("facture-ajoutee")?.type).toBe("succes");
    for (const inconnu of ["", "n-importe-quoi", "<script>", "constructor", "__proto__", "toString"]) {
      expect(messagePourCode(inconnu), inconnu).toBeNull();
    }
    for (const m of Object.values(MESSAGES_URL)) expect(m.texte.length).toBeGreaterThan(3);
  });
});