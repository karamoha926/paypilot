import { NOM_PRODUIT } from "@/lib/marque";

/** Export des données d'une entreprise (portabilité). Fonctions pures, testées. */

export type DonneesExport = {
  entreprise: Record<string, unknown> | null;
  compte?: { email: string | null; prenom: string | null } | null;
  contacts: unknown[];
  factures: unknown[];
  relances: unknown[];
  modeles: unknown[];
  verifications: unknown[];
};

export function construireExport(donnees: DonneesExport, exporteLe: string) {
  return {
    application: NOM_PRODUIT,
    format: 1,
    exporte_le: exporteLe,
    remarque: "Les montants (amount_cents) sont exprimés en centimes d'euro.",
    nombre: {
      contacts: donnees.contacts.length,
      factures: donnees.factures.length,
      relances: donnees.relances.length,
      modeles_de_messages: donnees.modeles.length,
      verifications_quotidiennes: donnees.verifications.length,
    },
    entreprise: donnees.entreprise,
    compte: donnees.compte ?? null,
    contacts: donnees.contacts,
    factures: donnees.factures,
    relances: donnees.relances,
    modeles_de_messages: donnees.modeles,
    verifications_quotidiennes: donnees.verifications,
  };
}

/** "paypilot-export-2026-11-26.json" */
export function nomFichierExport(exporteLe: string): string {
  return `${NOM_PRODUIT.toLowerCase()}-export-${exporteLe.slice(0, 10)}.json`;
}