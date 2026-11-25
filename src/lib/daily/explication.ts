import { PALIERS_CLIENT, type PalierClient } from "@/lib/reminders/modeles";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import { paliersActifsDepuis } from "@/lib/reminders/personnalisation";
import { formatDateFr } from "@/lib/invoices/affichage";
import { formaterQuand } from "@/lib/invoices/historique";

/**
 * Textes de la page "Que fait Paypilot chaque matin ?" : paliers de l'entreprise
 * et résumé de ses dernières vérifications. Fonctions pures, testées.
 */

export const DECLENCHEURS_PALIERS: Record<PalierClient, string> = {
  j_moins_3: "dans les 3 jours qui précèdent l’échéance",
  j_plus_3: "à partir de 3 jours de retard",
  j_plus_15: "à partir de 15 jours de retard",
  j_plus_30: "à partir de 30 jours de retard",
};

export type PalierDecrit = {
  palier: PalierClient;
  libelle: string;
  declencheur: string;
  actif: boolean;
};

/** Les quatre messages, avec leur état réel (activé ou désactivé par l'entreprise). */
export function decrirePaliers(
  lignes: { step: string; enabled: boolean }[]
): PalierDecrit[] {
  const actifs = paliersActifsDepuis(
    lignes.filter((l) => l.enabled === false).map((l) => l.step)
  );
  return PALIERS_CLIENT.map((palier) => ({
    palier,
    libelle: LIBELLES_PALIERS[palier],
    declencheur: DECLENCHEURS_PALIERS[palier],
    actif: actifs.has(palier),
  }));
}

export type ExecutionBrute = {
  runDate: string; // AAAA-MM-JJ
  status: string;
  preparedCount: number;
  cancelledCount: number;
  manualCount: number;
  supplierCount: number;
  recapStatus: string;
  startedAt: string;
  finishedAt: string | null;
};

export type ExecutionAffichee = {
  cle: string;
  quand: string;
  statut: string;
  ton: "ok" | "alerte" | "attente";
  lignes: string[];
};

const s = (n: number) => (n > 1 ? "s" : "");

export function resumerExecution(run: ExecutionBrute): ExecutionAffichee {
  const lignes: string[] = [];

  if (run.status === "echec") {
    lignes.push(
      "La vérification a rencontré un problème : elle sera retentée à la prochaine exécution."
    );
  } else if (run.status === "en_cours") {
    lignes.push("La vérification est en cours.");
  } else {
    const n = {
      prepares: run.preparedCount,
      annules: run.cancelledCount,
      reprises: run.manualCount,
      fournisseurs: run.supplierCount,
    };
    if (n.prepares > 0) {
      lignes.push(`${n.prepares} message${s(n.prepares)} préparé${s(n.prepares)} à valider`);
    }
    if (n.annules > 0) {
      lignes.push(
        `${n.annules} message${s(n.annules)} annulé${s(n.annules)} (devenu${s(n.annules)} inutile${s(n.annules)})`
      );
    }
    if (n.reprises > 0) {
      lignes.push(`${n.reprises} facture${s(n.reprises)} à reprendre vous-même`);
    }
    if (n.fournisseurs > 0) {
      lignes.push(`${n.fournisseurs} rappel${s(n.fournisseurs)} fournisseur`);
    }
    if (lignes.length === 0) lignes.push("Rien de nouveau à signaler.");

    switch (run.recapStatus) {
      case "envoye":
        lignes.push("Récapitulatif envoyé par email.");
        break;
      case "echec":
        lignes.push("Le récapitulatif n’a pas pu être envoyé.");
        break;
      case "a_envoyer":
      case "envoi_en_cours":
        lignes.push("Récapitulatif en cours d’envoi.");
        break;
      default:
        lignes.push("Pas de récapitulatif : rien de nouveau.");
    }
  }

  const instant = Date.parse(run.finishedAt ?? run.startedAt);
  const quand = Number.isNaN(instant)
    ? formatDateFr(run.runDate)
    : formaterQuand({ instant, avecHeure: true });

  const statut =
    run.status === "echec"
      ? "Problème"
      : run.status === "en_cours"
        ? "En cours"
        : "Terminée";

  const ton: ExecutionAffichee["ton"] =
    run.status === "echec" || run.recapStatus === "echec"
      ? "alerte"
      : run.status === "en_cours"
        ? "attente"
        : "ok";

  return { cle: `${run.runDate}-${run.startedAt}`, quand, statut, ton, lignes };
}