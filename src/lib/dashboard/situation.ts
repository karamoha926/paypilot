import {
  getInvoiceTiming,
  todayInParis,
  type InvoiceStatus,
  type InvoiceTiming,
} from "@/lib/invoices/dates";
import { libelleEcheance } from "@/lib/invoices/affichage";
import type { Direction } from "@/lib/invoices/validation";
import { formatCents } from "@/lib/money";

/**
 * Situation financière affichée sur le tableau de bord : UN SEUL endroit, testé.
 * Tous les montants sont des centimes entiers. Ce que l'on vous doit (à encaisser)
 * et ce que vous devez (à payer) ne sont jamais additionnés.
 */

export type FactureSituation = {
  id: string;
  direction: Direction;
  status: InvoiceStatus;
  numero: string;
  amountCents: number;
  dueDate: string; // AAAA-MM-JJ
  paidAt: string | null; // horodatage ISO
  createdAt: string; // horodatage ISO
  contactId: string;
  contactNom: string;
  contactEmail: string | null;
};

export type EcheanceProche = {
  id: string;
  nom: string;
  numero: string;
  montantCents: number;
  dueDate: string;
  jours: number;
};

export type ClientEnRetard = {
  contactId: string;
  nom: string;
  factures: number;
  totalCents: number;
  joursMax: number;
  sansEmail: boolean;
};

export type FactureRecente = {
  id: string;
  nom: string;
  numero: string;
  montantCents: number;
  direction: Direction;
  etat: InvoiceTiming["state"];
  libelle: string;
};

export type Situation = {
  vide: boolean;
  aEncaisserCents: number;
  aEncaisserCount: number;
  retardCents: number;
  retardCount: number;
  encaisseMoisCents: number;
  encaisseMoisCount: number;
  payeesCount: number;
  aPayerCents: number;
  aPayerCount: number;
  aPayerRetardCents: number;
  aPayerRetardCount: number;
  aPayerProchaine: { dueDate: string; jours: number } | null;
  semaineCents: number;
  semaineCount: number;
  prochainesEcheances: EcheanceProche[];
  clientsEnRetard: ClientEnRetard[];
  clientsSansEmailEnRetard: number;
  dernieresFactures: FactureRecente[];
};

export function pluriel(nombre: number, mot: string): string {
  return `${nombre} ${mot}${nombre > 1 ? "s" : ""}`;
}

/** Le jour (AAAA-MM-JJ, heure de Paris) d'un horodatage. */
function jourParis(horodatage: string | null): string | null {
  if (!horodatage) return null;
  const instant = new Date(horodatage);
  if (Number.isNaN(instant.getTime())) return null;
  return todayInParis(instant);
}

const MAX_LISTE = 5;

export function calculerSituation(
  factures: FactureSituation[],
  aujourdhui: string
): Situation {
  const mois = aujourdhui.slice(0, 7);

  let aEncaisserCents = 0;
  let aEncaisserCount = 0;
  let retardCents = 0;
  let retardCount = 0;
  let encaisseMoisCents = 0;
  let encaisseMoisCount = 0;
  let payeesCount = 0;
  let aPayerCents = 0;
  let aPayerCount = 0;
  let aPayerRetardCents = 0;
  let aPayerRetardCount = 0;
  let aPayerProchaine: { dueDate: string; jours: number } | null = null;
  let semaineCents = 0;
  let semaineCount = 0;
  const echeances: EcheanceProche[] = [];
  const parClient = new Map<string, ClientEnRetard>();

  for (const f of factures) {
    const timing = getInvoiceTiming(
      { status: f.status, dueDate: f.dueDate },
      aujourdhui
    );

    if (f.direction === "a_encaisser") {
      if (timing.state === "payee") {
        payeesCount += 1;
        const jourPaiement = jourParis(f.paidAt);
        if (jourPaiement !== null && jourPaiement.startsWith(mois)) {
          encaisseMoisCents += f.amountCents;
          encaisseMoisCount += 1;
        }
        continue;
      }

      aEncaisserCents += f.amountCents;
      aEncaisserCount += 1;

      if (timing.state === "en_retard") {
        retardCents += f.amountCents;
        retardCount += 1;
        const existant = parClient.get(f.contactId);
        if (existant) {
          existant.factures += 1;
          existant.totalCents += f.amountCents;
          existant.joursMax = Math.max(existant.joursMax, timing.daysLate);
        } else {
          parClient.set(f.contactId, {
            contactId: f.contactId,
            nom: f.contactNom,
            factures: 1,
            totalCents: f.amountCents,
            joursMax: timing.daysLate,
            sansEmail: (f.contactEmail ?? "").trim() === "",
          });
        }
      } else {
        echeances.push({
          id: f.id,
          nom: f.contactNom,
          numero: f.numero,
          montantCents: f.amountCents,
          dueDate: f.dueDate,
          jours: timing.daysUntilDue,
        });
        if (timing.daysUntilDue <= 7) {
          semaineCents += f.amountCents;
          semaineCount += 1;
        }
      }
    } else {
      // Factures fournisseurs : comptées à part, jamais mélangées aux précédentes.
      if (timing.state === "payee") continue;
      aPayerCents += f.amountCents;
      aPayerCount += 1;
      if (timing.state === "en_retard") {
        aPayerRetardCents += f.amountCents;
        aPayerRetardCount += 1;
      } else if (aPayerProchaine === null || f.dueDate < aPayerProchaine.dueDate) {
        aPayerProchaine = { dueDate: f.dueDate, jours: timing.daysUntilDue };
      }
    }
  }

  echeances.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) || a.nom.localeCompare(b.nom, "fr")
  );

  const clientsEnRetard = [...parClient.values()].sort(
    (a, b) =>
      b.joursMax - a.joursMax ||
      b.totalCents - a.totalCents ||
      a.nom.localeCompare(b.nom, "fr")
  );

  const dernieresFactures: FactureRecente[] = [...factures]
    .sort(
      (a, b) =>
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        a.id.localeCompare(b.id)
    )
    .slice(0, MAX_LISTE)
    .map((f) => {
      const timing = getInvoiceTiming(
        { status: f.status, dueDate: f.dueDate },
        aujourdhui
      );
      return {
        id: f.id,
        nom: f.contactNom,
        numero: f.numero,
        montantCents: f.amountCents,
        direction: f.direction,
        etat: timing.state,
        libelle: libelleEcheance(timing),
      };
    });

  return {
    vide: factures.length === 0,
    aEncaisserCents,
    aEncaisserCount,
    retardCents,
    retardCount,
    encaisseMoisCents,
    encaisseMoisCount,
    payeesCount,
    aPayerCents,
    aPayerCount,
    aPayerRetardCents,
    aPayerRetardCount,
    aPayerProchaine,
    semaineCents,
    semaineCount,
    prochainesEcheances: echeances.slice(0, MAX_LISTE),
    clientsEnRetard,
    clientsSansEmailEnRetard: clientsEnRetard.filter((c) => c.sansEmail).length,
    dernieresFactures,
  };
}

/** La phrase d'accueil : « Vous avez 3 factures en retard pour un montant de ... ». */
export function phraseDeSituation(p: {
  retardCount: number;
  retardCents: number;
  relancesAValider: number;
}): string {
  const retard =
    p.retardCount > 0
      ? `Vous avez ${pluriel(p.retardCount, "facture")} en retard pour un montant de ${formatCents(p.retardCents)}`
      : null;
  const relances =
    p.relancesAValider > 0
      ? `${pluriel(p.relancesAValider, "relance")} à valider`
      : null;

  if (retard && relances) return `${retard} et ${relances}.`;
  if (retard) return `${retard}.`;
  if (relances) return `Aucune facture en retard, mais vous avez ${relances}.`;
  return "Aucune facture en retard et aucune relance à valider : tout est à jour.";
}

export type Action = {
  id: string;
  niveau: "urgent" | "important" | "info";
  titre: string;
  detail: string;
  href: string;
  libelleLien: string;
};

/** Les actions à faire, de la plus urgente à la moins urgente (5 au maximum). */
export function construireActions(entree: {
  situation: Situation;
  relancesAValider: number;
  reprises: number;
}): Action[] {
  const { situation: s, relancesAValider, reprises } = entree;
  const actions: Action[] = [];

  if (reprises > 0) {
    actions.push({
      id: "reprises",
      niveau: "urgent",
      titre: `${pluriel(reprises, "facture")} à reprendre vous-même`,
      detail:
        "45 jours de retard ou plus : les relances automatiques sont arrêtées. Le mieux est de contacter directement le client.",
      href: "/factures",
      libelleLien: "Voir mes factures",
    });
  }
  if (relancesAValider > 0) {
    actions.push({
      id: "relances",
      niveau: "important",
      titre: `${pluriel(relancesAValider, "relance")} à valider`,
      detail: "Aucun message ne part sans votre confirmation.",
      href: "#relances",
      libelleLien: "Voir les relances",
    });
  }
  if (s.clientsSansEmailEnRetard > 0) {
    actions.push({
      id: "sans-email",
      niveau: "important",
      titre: `${pluriel(s.clientsSansEmailEnRetard, "client")} en retard sans adresse email`,
      detail:
        "Sans adresse email, Paypilot ne peut pas leur envoyer de relance.",
      href: "/factures",
      libelleLien: "Voir mes factures",
    });
  }
  if (s.aPayerRetardCount > 0) {
    const s2 = s.aPayerRetardCount > 1 ? "s" : "";
    actions.push({
      id: "fournisseurs",
      niveau: "important",
      titre: `${s.aPayerRetardCount} facture${s2} fournisseur${s2} en retard`,
      detail: `${formatCents(s.aPayerRetardCents)} à payer à vos fournisseurs.`,
      href: "/factures",
      libelleLien: "Voir mes factures",
    });
  }
  if (s.semaineCount > 0) {
    actions.push({
      id: "semaine",
      niveau: "info",
      titre: `${pluriel(s.semaineCount, "facture")} à encaisser cette semaine`,
      detail: `${formatCents(s.semaineCents)} attendus dans les 7 prochains jours.`,
      href: "#echeances",
      libelleLien: "Voir les échéances",
    });
  }

  return actions.slice(0, 5);
}

/** Le prénom enregistré dans le compte, nettoyé, ou null s'il n'y en a pas. */
export function lirePrenom(metadonnees: unknown): string | null {
  if (typeof metadonnees !== "object" || metadonnees === null) return null;
  const brut = (metadonnees as Record<string, unknown>).first_name;
  if (typeof brut !== "string") return null;
  const propre = brut
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 40)
    .trim();
  if (propre === "") return null;
  return propre.charAt(0).toLocaleUpperCase("fr-FR") + propre.slice(1);
}