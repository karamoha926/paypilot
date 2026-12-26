import { ajouterJours } from "@/lib/dashboard/encaissements";
import { pluriel } from "@/lib/dashboard/situation";
import { todayInParis } from "@/lib/invoices/dates";
import { formatCents } from "@/lib/money";

/**
 * La base enregistre le TYPE de l'événement et ses données ; les textes sont écrits ici.
 * Un type inconnu (ajouté plus tard) s'affiche en notification neutre au lieu de casser la page.
 */

export const KINDS_CONNUS = [
  "relance_envoyee",
  "relance_echec",
  "relances_a_valider",
  "echeance",
  "paiement",
  "recap_echec",
  "incident",
] as const;

export type NotificationLigne = {
  id: string;
  kind: string;
  data: unknown;
  created_at: string;
  read_at: string | null;
};

export type NiveauNotification = "important" | "ordinaire";
export type TonNotification = "danger" | "warning" | "brand" | "neutre";
export type IconeNotification = "alerte" | "envoi" | "echeance" | "encaisse" | "info";

export type NotificationRendue = {
  id: string;
  kind: string;
  niveau: NiveauNotification;
  ton: TonNotification;
  icone: IconeNotification;
  titre: string;
  texte: string;
  href: string | null;
  creeLe: string;
  lue: boolean;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function objet(valeur: unknown): Record<string, unknown> {
  return typeof valeur === "object" && valeur !== null && !Array.isArray(valeur)
    ? (valeur as Record<string, unknown>)
    : {};
}
function chaine(valeur: unknown): string {
  return typeof valeur === "string" ? valeur.trim().slice(0, 200) : "";
}
function nombre(valeur: unknown): number {
  return typeof valeur === "number" && Number.isFinite(valeur) ? Math.round(valeur) : 0;
}
/** Un lien vers une facture : l'identifiant doit être un vrai identifiant, sinon on retombe sur la page de repli. */
function lienFacture(d: Record<string, unknown>, base: string, repli: string): string {
  const id = chaine(d.invoice_id);
  return UUID.test(id) ? `${base}${id}` : repli;
}

export function rendreNotification(ligne: NotificationLigne): NotificationRendue {
  const d = objet(ligne.data);
  const client = chaine(d.client) || "un client";
  const numero = chaine(d.numero) || "—";
  const base = {
    id: ligne.id,
    kind: ligne.kind,
    creeLe: ligne.created_at,
    lue: ligne.read_at !== null,
  };

  switch (ligne.kind) {
    case "relance_envoyee":
      return {
        ...base,
        niveau: "ordinaire",
        ton: "brand",
        icone: "envoi",
        titre: "Relance envoyée",
        texte: `${client} · facture ${numero}${d.is_test === true ? " (envoi de test)" : ""}`,
        href: lienFacture(d, "/factures/historique?facture=", "/relances"),
      };
    case "relance_echec": {
      const erreur = chaine(d.erreur);
      return {
        ...base,
        niveau: "important",
        ton: "danger",
        icone: "alerte",
        titre: "Échec d’envoi d’une relance",
        texte: `${client} · facture ${numero}. ${erreur || "L’email n’a pas pu être envoyé."}`,
        href: lienFacture(d, "/factures/relance?facture=", "/relances"),
      };
    }
    case "relances_a_valider": {
      const n = Math.max(nombre(d.count), 1);
      return {
        ...base,
        niveau: "important",
        ton: "warning",
        icone: "envoi",
        titre: `${pluriel(n, "relance")} à valider`,
        texte: "Relisez-les, puis confirmez l’envoi : rien ne part sans vous.",
        href: "/relances",
      };
    }
    case "echeance": {
      const aEncaisser = nombre(d.a_encaisser_count);
      const aPayer = nombre(d.a_payer_count);
      const morceaux: string[] = [];
      if (aEncaisser > 0) {
        morceaux.push(`${pluriel(aEncaisser, "facture")} à encaisser (${formatCents(nombre(d.a_encaisser_cents))})`);
      }
      if (aPayer > 0) {
        morceaux.push(`${pluriel(aPayer, "facture")} à payer (${formatCents(nombre(d.a_payer_cents))})`);
      }
      return {
        ...base,
        niveau: "important",
        ton: "warning",
        icone: "echeance",
        titre: "Factures à échéance aujourd’hui",
        texte: morceaux.length > 0 ? morceaux.join(" · ") : "Des factures arrivent à échéance.",
        href: "/factures",
      };
    }
    case "paiement": {
      const montant = d.amount_cents === undefined ? null : nombre(d.amount_cents);
      return {
        ...base,
        niveau: "ordinaire",
        ton: "brand",
        icone: "encaisse",
        titre: "Paiement enregistré",
        texte:
          montant !== null
            ? `${formatCents(montant)} de ${client} · facture ${numero}`
            : `${client} · facture ${numero}`,
        href: lienFacture(d, "/factures/historique?facture=", "/factures"),
      };
    }
    case "recap_echec":
      return {
        ...base,
        niveau: "important",
        ton: "danger",
        icone: "alerte",
        titre: "Échec de l’email récapitulatif",
        texte: "Le récapitulatif du matin n’a pas pu être envoyé. Vos relances restent disponibles dans Paypilot.",
        href: "/relances",
      };
    case "incident":
      return {
        ...base,
        niveau: "important",
        ton: "danger",
        icone: "alerte",
        titre: "Incident lors de la vérification du matin",
        texte: "La vérification quotidienne a rencontré une erreur. Si le problème se répète, contactez-nous.",
        href: "/aide",
      };
    default:
      return {
        ...base,
        niveau: "ordinaire",
        ton: "neutre",
        icone: "info",
        titre: "Notification",
        texte: "Nouvelle information.",
        href: null,
      };
  }
}

/** Le texte du badge rouge : rien à zéro, « 9+ » au-delà de 9. */
export function libelleBadge(nonLues: number): string | null {
  if (!Number.isFinite(nonLues) || nonLues <= 0) return null;
  return nonLues > 9 ? "9+" : String(Math.floor(nonLues));
}

const HEURE = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  hour: "2-digit",
  minute: "2-digit",
});
const JOUR_MOIS = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  day: "numeric",
  month: "short",
});

/** « À l'instant », « Il y a 5 min », « Il y a 3 h », « Hier à 14:30 », « 10 déc. à 10:05 ». */
export function quandRelatif(iso: string, maintenant: number): string {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) return "";
  const minutes = Math.floor(Math.max(0, maintenant - instant) / 60000);
  if (minutes < 1) return "À l’instant";
  if (minutes < 60) return `Il y a ${minutes} min`;

  const jour = todayInParis(new Date(instant));
  const aujourdhui = todayInParis(new Date(maintenant));
  if (jour === aujourdhui) return `Il y a ${Math.floor(minutes / 60)} h`;

  const heure = HEURE.format(new Date(instant));
  if (jour === ajouterJours(aujourdhui, -1)) return `Hier à ${heure}`;
  return `${JOUR_MOIS.format(new Date(instant))} à ${heure}`;
}