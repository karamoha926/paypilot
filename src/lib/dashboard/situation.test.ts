import { describe, expect, it } from "vitest";
import {
  calculerSituation,
  construireActions,
  lirePrenom,
  phraseDeSituation,
  type FactureSituation,
} from "./situation";

const normaliser = (texte: string) => texte.replace(/\s/g, " ");
const AUJOURDHUI = "2026-12-21";

function f(id: string, p: Partial<FactureSituation>): FactureSituation {
  return {
    id,
    direction: "a_encaisser",
    status: "a_payer",
    numero: `F-${id}`,
    amountCents: 1000,
    dueDate: "2027-01-31",
    paidAt: null,
    createdAt: "2026-11-01T09:00:00Z",
    contactId: "c0",
    contactNom: "Contact",
    contactEmail: "contact@exemple.fr",
    ...p,
  };
}

const JEU: FactureSituation[] = [
  f("f1", { amountCents: 100000, dueDate: "2026-12-01", contactId: "c1", contactNom: "Alpha", createdAt: "2026-11-01T09:00:00Z" }),
  f("f2", { amountCents: 50000, dueDate: "2026-12-15", contactId: "c1", contactNom: "Alpha", createdAt: "2026-11-02T09:00:00Z" }),
  f("f3", { amountCents: 30000, dueDate: "2026-12-10", contactId: "c2", contactNom: "Beta", contactEmail: null, createdAt: "2026-11-03T09:00:00Z" }),
  f("f4", { amountCents: 20000, dueDate: "2026-12-21", contactId: "c3", contactNom: "Gamma", createdAt: "2026-11-04T09:00:00Z" }),
  f("f5", { amountCents: 10000, dueDate: "2026-12-28", contactId: "c3", contactNom: "Gamma", createdAt: "2026-11-05T09:00:00Z" }),
  f("f6", { amountCents: 5000, dueDate: "2027-02-01", contactId: "c4", contactNom: "Delta", createdAt: "2026-11-06T09:00:00Z" }),
  f("f7", { amountCents: 70000, status: "payee", paidAt: "2026-12-03T08:00:00Z", dueDate: "2026-11-20", contactId: "c1", contactNom: "Alpha", createdAt: "2026-11-07T09:00:00Z" }),
  // Payée le 30/11 à 23 h 30 en heure universelle = le 1er décembre à 0 h 30 à Paris.
  f("f8", { amountCents: 8000, status: "payee", paidAt: "2026-11-30T23:30:00Z", dueDate: "2026-11-25", contactId: "c4", contactNom: "Delta", createdAt: "2026-11-08T09:00:00Z" }),
  f("f9", { amountCents: 90000, status: "payee", paidAt: "2026-11-10T10:00:00Z", dueDate: "2026-11-01", contactId: "c4", contactNom: "Delta", createdAt: "2026-11-09T09:00:00Z" }),
  f("f10", { direction: "a_payer", amountCents: 40000, dueDate: "2026-12-18", contactId: "s1", contactNom: "Fourn1", createdAt: "2026-11-10T09:00:00Z" }),
  f("f11", { direction: "a_payer", amountCents: 25000, dueDate: "2026-12-30", contactId: "s2", contactNom: "Fourn2", createdAt: "2026-11-11T09:00:00Z" }),
  f("f12", { direction: "a_payer", amountCents: 12000, status: "payee", paidAt: "2026-12-05T08:00:00Z", dueDate: "2026-12-01", contactId: "s1", contactNom: "Fourn1", createdAt: "2026-11-12T09:00:00Z" }),
];

describe("calculerSituation : les chiffres", () => {
  const s = calculerSituation(JEU, AUJOURDHUI);

  it("sépare ce qu'on vous doit de ce que vous devez", () => {
    expect(s.vide).toBe(false);
    expect(s.aEncaisserCount).toBe(6);
    expect(s.aEncaisserCents).toBe(215000);
    expect(s.retardCount).toBe(3);
    expect(s.retardCents).toBe(180000);
    expect(s.payeesCount).toBe(3); // la facture fournisseur payée n'est pas comptée
    expect(s.aPayerCount).toBe(2);
    expect(s.aPayerCents).toBe(65000);
    expect(s.aPayerRetardCount).toBe(1);
    expect(s.aPayerRetardCents).toBe(40000);
    expect(s.aPayerProchaine).toEqual({ dueDate: "2026-12-30", jours: 9 });
  });

  it("compte l'encaissé du mois à l'heure de Paris", () => {
    // 70 000 (3 déc.) + 8 000 (1er déc., 0 h 30 à Paris) ; la facture de novembre est exclue.
    expect(s.encaisseMoisCents).toBe(78000);
    expect(s.encaisseMoisCount).toBe(2);
  });

  it("calcule les échéances de la semaine", () => {
    expect(s.semaineCount).toBe(2); // aujourd'hui et dans 7 jours
    expect(s.semaineCents).toBe(30000);
  });
});

describe("calculerSituation : les listes", () => {
  const s = calculerSituation(JEU, AUJOURDHUI);

  it("classe les prochaines échéances par date", () => {
    expect(s.prochainesEcheances.map((e) => [e.id, e.jours])).toEqual([
      ["f4", 0],
      ["f5", 7],
      ["f6", 42],
    ]);
  });

  it("regroupe les clients en retard, du plus en retard au moins en retard", () => {
    expect(s.clientsEnRetard).toEqual([
      { contactId: "c1", nom: "Alpha", factures: 2, totalCents: 150000, joursMax: 20, sansEmail: false },
      { contactId: "c2", nom: "Beta", factures: 1, totalCents: 30000, joursMax: 11, sansEmail: true },
    ]);
    expect(s.clientsSansEmailEnRetard).toBe(1);
  });

  it("liste les 5 dernières factures ajoutées, fournisseurs compris", () => {
    expect(s.dernieresFactures.map((d) => [d.id, d.etat])).toEqual([
      ["f12", "payee"],
      ["f11", "a_venir"],
      ["f10", "en_retard"],
      ["f9", "payee"],
      ["f8", "payee"],
    ]);
    expect(s.dernieresFactures[1].direction).toBe("a_payer");
  });
});

describe("calculerSituation : compte sans facture", () => {
  it("renvoie un tableau vide, tout à zéro", () => {
    const s = calculerSituation([], AUJOURDHUI);
    expect(s.vide).toBe(true);
    expect(s.aEncaisserCents).toBe(0);
    expect(s.prochainesEcheances).toEqual([]);
    expect(s.clientsEnRetard).toEqual([]);
    expect(s.dernieresFactures).toEqual([]);
    expect(s.aPayerProchaine).toBeNull();
  });
});

describe("phraseDeSituation", () => {
  it("s'adapte au singulier, au pluriel et à chaque cas", () => {
    expect(
      normaliser(phraseDeSituation({ retardCount: 3, retardCents: 185000, relancesAValider: 2 }))
    ).toBe("Vous avez 3 factures en retard pour un montant de 1 850,00 € et 2 relances à valider.");
    expect(
      normaliser(phraseDeSituation({ retardCount: 1, retardCents: 12050, relancesAValider: 1 }))
    ).toBe("Vous avez 1 facture en retard pour un montant de 120,50 € et 1 relance à valider.");
    expect(
      normaliser(phraseDeSituation({ retardCount: 2, retardCents: 30000, relancesAValider: 0 }))
    ).toBe("Vous avez 2 factures en retard pour un montant de 300,00 €.");
    expect(
      phraseDeSituation({ retardCount: 0, retardCents: 0, relancesAValider: 3 })
    ).toBe("Aucune facture en retard, mais vous avez 3 relances à valider.");
    expect(
      phraseDeSituation({ retardCount: 0, retardCents: 0, relancesAValider: 0 })
    ).toBe("Aucune facture en retard et aucune relance à valider : tout est à jour.");
  });
});

describe("construireActions", () => {
  it("classe les actions de la plus urgente à la moins urgente", () => {
    const actions = construireActions({
      situation: calculerSituation(JEU, AUJOURDHUI),
      relancesAValider: 2,
      reprises: 1,
    });
    expect(actions.map((a) => [a.id, a.niveau])).toEqual([
      ["reprises", "urgent"],
      ["relances", "important"],
      ["sans-email", "important"],
      ["fournisseurs", "important"],
      ["semaine", "info"],
    ]);
    expect(actions[0].titre).toBe("1 facture à reprendre vous-même");
    expect(actions[1].titre).toBe("2 relances à valider");
    expect(actions[2].titre).toBe("1 client en retard sans adresse email");
    expect(actions[3].titre).toBe("1 facture fournisseur en retard");
  });

  it("ne renvoie rien quand il n'y a rien d'urgent", () => {
    const calme = calculerSituation([f("a", { dueDate: "2027-03-01" })], AUJOURDHUI);
    expect(construireActions({ situation: calme, relancesAValider: 0, reprises: 0 })).toEqual([]);
  });
});

describe("lirePrenom", () => {
  it("nettoie le prénom, ou renvoie null s'il n'y en a pas", () => {
    expect(lirePrenom({ first_name: "  thomas " })).toBe("Thomas");
    expect(lirePrenom({ first_name: "Th\u0000omas" })).toBe("Thomas");
    expect(lirePrenom({ first_name: "a".repeat(60) })?.length).toBe(40);
    for (const valeur of [null, undefined, {}, { first_name: "" }, { first_name: "   " }, { first_name: 42 }, "texte"]) {
      expect(lirePrenom(valeur)).toBeNull();
    }
  });
});