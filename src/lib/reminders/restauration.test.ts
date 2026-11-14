import { describe, expect, it } from "vitest";
import { relanceARestaurer } from "./restauration";

describe("relanceARestaurer", () => {
  it("ne restaure rien sans relance annulée", () => {
    expect(relanceARestaurer({ state: "en_retard", daysLate: 20 }, [])).toBeNull();
  });

  it("restaure la relance annulée du palier actuel, et elle seule", () => {
    const relances = [
      { id: "r3", step: "j_plus_3", status: "annulee" },
      { id: "r15", step: "j_plus_15", status: "annulee" },
    ];
    expect(
      relanceARestaurer({ state: "en_retard", daysLate: 20 }, relances)
    ).toBe("r15");
  });

  it("ignore les autres paliers et les relances qui ne sont pas annulées", () => {
    const relances = [
      { id: "r3", step: "j_plus_3", status: "annulee" },
      { id: "r15", step: "j_plus_15", status: "envoyee" },
      { id: "r15b", step: "j_plus_15", status: "echec" },
    ];
    expect(
      relanceARestaurer({ state: "en_retard", daysLate: 20 }, relances)
    ).toBeNull();
  });

  it("gère la reprise manuelle à 45 jours et le rappel avant l'échéance", () => {
    expect(
      relanceARestaurer({ state: "en_retard", daysLate: 50 }, [
        { id: "r45", step: "j_plus_45", status: "annulee" },
      ])
    ).toBe("r45");

    const rappel = [{ id: "rm3", step: "j_moins_3", status: "annulee" }];
    expect(relanceARestaurer({ state: "a_venir", daysUntilDue: 2 }, rappel)).toBe("rm3");
    expect(relanceARestaurer({ state: "a_venir", daysUntilDue: 10 }, rappel)).toBeNull();
  });

  it("ne restaure rien pour une facture payée", () => {
    expect(
      relanceARestaurer({ state: "payee" }, [
        { id: "r", step: "j_plus_15", status: "annulee" },
      ])
    ).toBeNull();
  });
});