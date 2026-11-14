import type { Direction } from "@/lib/invoices/validation";
import type { LigneEnErreur, LigneValide } from "./lecture";

/**
 * Prépare l'import : repère les factures déjà présentes dans le compte
 * et regroupe les clients/fournisseurs à créer. Fonctions pures, testées.
 */

/** Clé d'une facture : même client, même numéro, majuscules ignorées. */
export function cleFacture(direction: string, nom: string, numero: string): string {
  return `${direction}|${nom.trim().toLowerCase()}|${numero.trim().toLowerCase()}`;
}

export function kindPourDirection(direction: Direction): "client" | "fournisseur" {
  return direction === "a_encaisser" ? "client" : "fournisseur";
}

/** Clé d'un client ou fournisseur : même type, même nom, majuscules ignorées. */
export function cleContact(kind: string, nom: string): string {
  return `${kind}|${nom.trim().toLowerCase()}`;
}

export function separerDoublons(
  valides: LigneValide[],
  existants: ReadonlySet<string>
): { nouvelles: LigneValide[]; doublons: LigneEnErreur[] } {
  const nouvelles: LigneValide[] = [];
  const doublons: LigneEnErreur[] = [];

  for (const ligne of valides) {
    const v = ligne.valeurs;
    if (existants.has(cleFacture(v.direction, v.contactName, v.number))) {
      doublons.push({
        ligne: ligne.ligne,
        messages: [
          "Cette facture existe déjà dans votre compte (même client et même numéro).",
        ],
      });
    } else {
      nouvelles.push(ligne);
    }
  }

  return { nouvelles, doublons };
}

export type ContactAPreparer = {
  kind: "client" | "fournisseur";
  name: string;
  email: string | null;
};

/**
 * Un client n'est créé qu'une fois, même s'il apparaît sur plusieurs lignes.
 * Il garde la première écriture de son nom et la dernière adresse email renseignée.
 */
export function contactsAPreparer(lignes: LigneValide[]): ContactAPreparer[] {
  const parCle = new Map<string, ContactAPreparer>();

  for (const l of lignes) {
    const kind = kindPourDirection(l.valeurs.direction);
    const cle = cleContact(kind, l.valeurs.contactName);
    const existant = parCle.get(cle);
    if (!existant) {
      parCle.set(cle, {
        kind,
        name: l.valeurs.contactName,
        email: l.valeurs.contactEmail,
      });
    } else if (l.valeurs.contactEmail) {
      existant.email = l.valeurs.contactEmail;
    }
  }

  return [...parCle.values()];
}