import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import type { PalierClient } from "@/lib/reminders/modeles";

/**
 * Frise chronologique d'une facture, reconstituée à partir de ce qui est enregistré :
 * la facture elle-même et ses relances. Fonction pure, testée.
 * Les modifications d'une facture et les remises à payer ne sont pas enregistrées.
 */

export type FactureHistorique = {
  createdAt: string; // horodatage ISO
  dueDate: string; // AAAA-MM-JJ
  status: string; // a_payer | payee
  paidAt: string | null;
};

export type RelanceHistorique = {
  id: string;
  step: string;
  status: string;
  createdAt: string;
  sentAt: string | null;
  toEmail: string | null;
  isTest: boolean;
  errorMessage: string | null;
};

export type TypeEvenement =
  | "creation"
  | "echeance"
  | "paiement"
  | "envoyee"
  | "echec"
  | "attente"
  | "annulee"
  | "en_cours"
  | "reprise";

export type EvenementHistorique = {
  cle: string;
  instant: number; // millisecondes
  avecHeure: boolean;
  type: TypeEvenement;
  titre: string;
  detail: string | null;
};

function libelleEtape(step: string): string {
  if (step === "j_plus_45") return "Reprise manuelle";
  return LIBELLES_PALIERS[step as PalierClient] ?? step;
}

function instantDe(iso: string): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

function evenementRelance(r: RelanceHistorique): EvenementHistorique {
  const libelle = libelleEtape(r.step);
  const base = { cle: `relance-${r.id}`, avecHeure: true };

  if (r.step === "j_plus_45" && r.status === "a_valider") {
    return {
      ...base,
      instant: instantDe(r.createdAt),
      type: "reprise",
      titre: "Reprise manuelle signalée",
      detail:
        "Plus de 45 jours de retard : les relances automatiques sont arrêtées, le mieux est de contacter le client directement.",
    };
  }

  switch (r.status) {
    case "envoyee":
      return {
        ...base,
        instant: instantDe(r.sentAt ?? r.createdAt),
        type: "envoyee",
        titre: `Message envoyé · ${libelle}`,
        detail: r.isTest
          ? `Envoi de test : le client n'a rien reçu.${r.toEmail ? ` Destinataire prévu : ${r.toEmail}` : ""}`
          : r.toEmail
            ? `Envoyé à ${r.toEmail}`
            : null,
      };
    case "echec":
      return {
        ...base,
        instant: instantDe(r.createdAt),
        type: "echec",
        titre: `Échec de l'envoi · ${libelle}`,
        detail: r.errorMessage,
      };
    case "a_valider":
      return {
        ...base,
        instant: instantDe(r.createdAt),
        type: "attente",
        titre: `Message préparé · ${libelle}`,
        detail: "En attente de votre validation.",
      };
    case "annulee":
      return {
        ...base,
        instant: instantDe(r.createdAt),
        type: "annulee",
        titre: `Message annulé · ${libelle}`,
        detail:
          r.errorMessage ??
          "Annulé : la facture a été payée ou sa situation a changé.",
      };
    case "envoi_en_cours":
      return {
        ...base,
        instant: instantDe(r.createdAt),
        type: "en_cours",
        titre: `Envoi en cours · ${libelle}`,
        detail: "Ne renvoyez pas ce message sans vérifier.",
      };
    case "a_verifier":
      return {
        ...base,
        instant: instantDe(r.createdAt),
        type: "en_cours",
        titre: `À vérifier manuellement · ${libelle}`,
        detail: "Envoi interrompu : vérifiez avant tout renvoi.",
      };
    default:
      return {
        ...base,
        instant: instantDe(r.createdAt),
        type: "attente",
        titre: libelle,
        detail: r.status,
      };
  }
}

/** Les événements, du plus récent au plus ancien. */
export function construireHistorique(
  facture: FactureHistorique,
  relances: RelanceHistorique[]
): EvenementHistorique[] {
  const evenements: EvenementHistorique[] = [];

  evenements.push({
    cle: "creation",
    instant: instantDe(facture.createdAt),
    avecHeure: true,
    type: "creation",
    titre: "Facture ajoutée",
    detail: null,
  });

  evenements.push({
    cle: "echeance",
    instant: instantDe(`${facture.dueDate}T00:00:00Z`),
    avecHeure: false,
    type: "echeance",
    titre: "Date d'échéance",
    detail: null,
  });

  for (const relance of relances) {
    evenements.push(evenementRelance(relance));
  }

  if (facture.status === "payee" && facture.paidAt) {
    evenements.push({
      cle: "paiement",
      instant: instantDe(facture.paidAt),
      avecHeure: true,
      type: "paiement",
      titre: "Marquée comme payée",
      detail: null,
    });
  }

  return evenements
    .map((evenement, index) => ({ evenement, index }))
    .sort((a, b) => b.evenement.instant - a.evenement.instant || b.index - a.index)
    .map((x) => x.evenement);
}

const formatHeure = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  dateStyle: "short",
  timeStyle: "short",
});
const formatJour = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC",
  dateStyle: "short",
});

/** "12/11/2026 08:15" pour un horodatage, "15/11/2026" pour une simple date. */
export function formaterQuand(evenement: {
  instant: number;
  avecHeure: boolean;
}): string {
  const date = new Date(evenement.instant);
  return evenement.avecHeure ? formatHeure.format(date) : formatJour.format(date);
}