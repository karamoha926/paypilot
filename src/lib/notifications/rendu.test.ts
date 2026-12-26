import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  KINDS_CONNUS,
  libelleBadge,
  quandRelatif,
  rendreNotification,
  type NotificationLigne,
} from "./rendu";

const normaliser = (texte: string) => texte.replace(/\s/g, " ");
const UUID = "123e4567-e89b-42d3-a456-426614174000";

function ligne(kind: string, data: unknown, p: Partial<NotificationLigne> = {}): NotificationLigne {
  return { id: "n1", kind, data, created_at: "2026-12-23T08:00:00Z", read_at: null, ...p };
}

describe("rendreNotification", () => {
  it("distingue les notifications importantes des ordinaires et écrit les textes", () => {
    const envoyee = rendreNotification(
      ligne("relance_envoyee", { invoice_id: UUID, client: "Alpha", numero: "F-1", is_test: true })
    );
    expect(envoyee).toMatchObject({
      niveau: "ordinaire",
      ton: "brand",
      titre: "Relance envoyée",
      href: `/factures/historique?facture=${UUID}`,
      lue: false,
    });
    expect(envoyee.texte).toBe("Alpha · facture F-1 (envoi de test)");

    const echec = rendreNotification(
      ligne("relance_echec", { invoice_id: UUID, client: "Alpha", numero: "F-1", erreur: "Refusé" })
    );
    expect(echec).toMatchObject({
      niveau: "important",
      ton: "danger",
      href: `/factures/relance?facture=${UUID}`,
    });
    expect(echec.texte).toContain("Refusé");

    expect(rendreNotification(ligne("relances_a_valider", { count: 1 })).titre).toBe("1 relance à valider");
    expect(rendreNotification(ligne("relances_a_valider", { count: 3 })).titre).toBe("3 relances à valider");
    expect(rendreNotification(ligne("relances_a_valider", { count: 3 })).niveau).toBe("important");

    const echeance = rendreNotification(
      ligne("echeance", { a_encaisser_count: 2, a_encaisser_cents: 150000, a_payer_count: 1, a_payer_cents: 40000 })
    );
    expect(echeance.niveau).toBe("important");
    expect(normaliser(echeance.texte)).toBe("2 factures à encaisser (1 500,00 €) · 1 facture à payer (400,00 €)");

    const paiement = rendreNotification(
      ligne("paiement", { invoice_id: UUID, client: "Alpha", numero: "F-1", amount_cents: 125050 })
    );
    expect(paiement).toMatchObject({ niveau: "ordinaire", ton: "brand", titre: "Paiement enregistré" });
    expect(normaliser(paiement.texte)).toBe("1 250,50 € de Alpha · facture F-1");

    for (const kind of ["recap_echec", "incident"]) {
      expect(rendreNotification(ligne(kind, {})), kind).toMatchObject({ niveau: "important", ton: "danger" });
    }

    expect(rendreNotification(ligne("paiement", {}, { read_at: "2026-12-23T09:00:00Z" })).lue).toBe(true);
  });

  it("résiste aux données absentes, invalides ou aux types inconnus", () => {
    expect(rendreNotification(ligne("type_futur", null))).toMatchObject({
      niveau: "ordinaire",
      ton: "neutre",
      titre: "Notification",
      href: null,
    });
    const abime = rendreNotification(ligne("relance_echec", { invoice_id: "../../x?y=1", client: 42 }));
    expect(abime.href).toBe("/relances"); // un identifiant invalide ne devient jamais un lien
    expect(abime.texte).toContain("un client");
    expect(rendreNotification(ligne("echeance", "n'importe quoi")).texte).toBe("Des factures arrivent à échéance.");
  });
});

describe("libelleBadge", () => {
  it("affiche le nombre, 9+ au-delà de 9, et rien à zéro", () => {
    expect(libelleBadge(0)).toBeNull();
    expect(libelleBadge(-3)).toBeNull();
    expect(libelleBadge(Number.NaN)).toBeNull();
    expect(libelleBadge(1)).toBe("1");
    expect(libelleBadge(2)).toBe("2");
    expect(libelleBadge(9)).toBe("9");
    expect(libelleBadge(10)).toBe("9+");
    expect(libelleBadge(150)).toBe("9+");
  });
});

describe("quandRelatif", () => {
  const MAINTENANT = Date.parse("2026-12-23T12:00:00Z"); // 13 h à Paris
  it("écrit le moment de façon lisible, à l'heure de Paris", () => {
    expect(quandRelatif("2026-12-23T11:59:40Z", MAINTENANT)).toBe("À l’instant");
    expect(quandRelatif("2026-12-23T11:55:00Z", MAINTENANT)).toBe("Il y a 5 min");
    expect(quandRelatif("2026-12-23T09:00:00Z", MAINTENANT)).toBe("Il y a 3 h");
    expect(quandRelatif("2026-12-22T13:30:00Z", MAINTENANT)).toBe("Hier à 14:30");
    const ancien = quandRelatif("2026-12-10T09:05:00Z", MAINTENANT);
    expect(ancien).toContain("10 déc");
    expect(ancien).toContain("10:05");
    expect(quandRelatif("pas une date", MAINTENANT)).toBe("");
  });
});

describe("accord avec la base", () => {
  it("la migration crée tous les types de notification que l'application sait afficher", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase", "migrations", "2026-12-notifications.sql"),
      "utf8"
    );
    for (const kind of KINDS_CONNUS) expect(sql, kind).toContain(`'${kind}'`);
  });
});