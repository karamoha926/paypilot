import { describe, expect, it } from "vitest";
import {
  decrirePaliers,
  resumerExecution,
  type ExecutionBrute,
} from "./explication";

const BASE: ExecutionBrute = {
  runDate: "2026-11-12",
  status: "termine",
  preparedCount: 0,
  cancelledCount: 0,
  manualCount: 0,
  supplierCount: 0,
  recapStatus: "non_necessaire",
  startedAt: "2026-11-12T07:00:00Z",
  finishedAt: "2026-11-12T07:05:00Z",
};

describe("resumerExecution", () => {
  it("une vérification sans nouveauté", () => {
    const r = resumerExecution(BASE);
    expect(r.statut).toBe("Terminée");
    expect(r.ton).toBe("ok");
    expect(r.lignes).toEqual([
      "Rien de nouveau à signaler.",
      "Pas de récapitulatif : rien de nouveau.",
    ]);
    expect(r.quand).toContain("12/11/2026");
    expect(r.quand).toContain("08:05");
  });

  it("gère le singulier et le pluriel de chaque compteur", () => {
    const pluriel = resumerExecution({
      ...BASE,
      preparedCount: 3,
      cancelledCount: 2,
      manualCount: 2,
      supplierCount: 2,
      recapStatus: "envoye",
    });
    expect(pluriel.lignes).toEqual([
      "3 messages préparés à valider",
      "2 messages annulés (devenus inutiles)",
      "2 factures à reprendre vous-même",
      "2 rappels fournisseur",
      "Récapitulatif envoyé par email.",
    ]);

    const singulier = resumerExecution({
      ...BASE,
      preparedCount: 1,
      cancelledCount: 1,
      manualCount: 1,
      supplierCount: 1,
    });
    expect(singulier.lignes.slice(0, 4)).toEqual([
      "1 message préparé à valider",
      "1 message annulé (devenu inutile)",
      "1 facture à reprendre vous-même",
      "1 rappel fournisseur",
    ]);
  });

  it("signale un problème de vérification ou d'envoi du récapitulatif", () => {
    const echec = resumerExecution({ ...BASE, status: "echec" });
    expect(echec.statut).toBe("Problème");
    expect(echec.ton).toBe("alerte");
    expect(echec.lignes[0]).toContain("problème");

    const recap = resumerExecution({ ...BASE, preparedCount: 1, recapStatus: "echec" });
    expect(recap.ton).toBe("alerte");
    expect(recap.lignes).toContain("Le récapitulatif n’a pas pu être envoyé.");
  });

  it("décrit une vérification en cours et un récapitulatif en cours d'envoi", () => {
    const enCours = resumerExecution({ ...BASE, status: "en_cours", finishedAt: null });
    expect(enCours.statut).toBe("En cours");
    expect(enCours.ton).toBe("attente");
    expect(enCours.lignes).toEqual(["La vérification est en cours."]);

    const envoi = resumerExecution({ ...BASE, preparedCount: 1, recapStatus: "a_envoyer" });
    expect(envoi.lignes).toContain("Récapitulatif en cours d’envoi.");
  });
});

describe("decrirePaliers", () => {
  it("montre les quatre messages, avec leur état réel", () => {
    const tous = decrirePaliers([]);
    expect(tous.map((p) => p.palier)).toEqual([
      "j_moins_3",
      "j_plus_3",
      "j_plus_15",
      "j_plus_30",
    ]);
    expect(tous.every((p) => p.actif)).toBe(true);

    const un = decrirePaliers([{ step: "j_plus_15", enabled: false }]);
    expect(un.find((p) => p.palier === "j_plus_15")?.actif).toBe(false);
    expect(un.filter((p) => p.actif)).toHaveLength(3);
    expect(un[0].declencheur).toContain("3 jours");
  });
});