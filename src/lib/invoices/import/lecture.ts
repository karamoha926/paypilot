import { parserCsv } from "./csv";
import {
  isValidIsoDate,
  validateInvoiceInput,
  type Direction,
  type InvoiceInput,
} from "@/lib/invoices/validation";

/**
 * Lecture d'un fichier de factures : transforme un CSV en lignes valides
 * et en lignes en erreur (avec la raison). Ne touche ni à la base ni à l'écran.
 * Réutilise la validation du formulaire : mêmes règles partout.
 */

export const MAX_LIGNES = 500;

const CHAMPS = [
  "direction",
  "contactName",
  "contactEmail",
  "number",
  "amount",
  "dueDate",
  "issueDate",
] as const;
type Champ = (typeof CHAMPS)[number];

const LIBELLES: Record<Champ, string> = {
  direction: "Type",
  contactName: "Client ou fournisseur",
  contactEmail: "Email",
  number: "Numéro",
  amount: "Montant",
  dueDate: "Échéance",
  issueDate: "Date d’émission",
};

// Titres de colonnes reconnus, écrits sans accent ni majuscule.
const SYNONYMES: Record<Champ, string[]> = {
  direction: ["type", "sens", "type de facture", "type facture", "direction"],
  contactName: [
    "client",
    "fournisseur",
    "nom",
    "tiers",
    "nom du client",
    "nom du fournisseur",
    "nom client",
    "nom fournisseur",
    "client fournisseur",
    "societe",
    "raison sociale",
    "contact",
  ],
  contactEmail: [
    "email",
    "e mail",
    "mail",
    "courriel",
    "adresse email",
    "adresse mail",
    "email client",
    "email fournisseur",
  ],
  number: [
    "numero",
    "numero de facture",
    "numero facture",
    "n facture",
    "n",
    "no",
    "num",
    "num facture",
    "facture",
    "reference",
    "ref",
    "reference facture",
  ],
  amount: ["montant", "montant ttc", "total ttc", "total", "ttc"],
  dueDate: ["echeance", "date d echeance", "date echeance", "date limite"],
  issueDate: [
    "date",
    "date d emission",
    "date emission",
    "date facture",
    "date de facture",
    "emission",
  ],
};

const A_ENCAISSER = [
  "a encaisser",
  "encaisser",
  "client",
  "clients",
  "vente",
  "ventes",
  "emise",
  "emises",
  "facture emise",
  "recette",
];
const A_PAYER = [
  "a payer",
  "payer",
  "fournisseur",
  "fournisseurs",
  "achat",
  "achats",
  "recue",
  "recues",
  "facture recue",
  "depense",
];

/** "Échéance" devient "echeance", "N°" devient "n", "E-mail" devient "e mail". */
export function normaliserEntete(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const CHAMP_PAR_ENTETE = new Map<string, Champ>();
for (const champ of CHAMPS) {
  for (const synonyme of SYNONYMES[champ]) {
    CHAMP_PAR_ENTETE.set(synonyme, champ);
  }
}

function lireDirection(cellule: string): Direction | null {
  const valeur = normaliserEntete(cellule);
  if (A_ENCAISSER.includes(valeur)) return "a_encaisser";
  if (A_PAYER.includes(valeur)) return "a_payer";
  return null;
}

/** Convertit une date saisie (15/11/2026, 15-11-26, 2026-11-15...) en AAAA-MM-JJ. */
export function normaliserDate(texte: string): string | null {
  const t = texte.trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?$/, "");
  if (t === "") return null;

  let annee: string;
  let mois: string;
  let jour: string;

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) {
    [, annee, mois, jour] = iso;
  } else {
    const fr = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/.exec(t);
    if (!fr) return null;
    jour = fr[1];
    mois = fr[2];
    annee = fr[3].length === 2 ? `20${fr[3]}` : fr[3];
  }

  const resultat = `${annee}-${mois.padStart(2, "0")}-${jour.padStart(2, "0")}`;
  return isValidIsoDate(resultat) ? resultat : null;
}

export type OptionsLecture = {
  /** Type à appliquer quand le fichier n'a pas de colonne "Type". */
  directionParDefaut: Direction | null;
};

export type LigneValide = { ligne: number; valeurs: InvoiceInput };
export type LigneEnErreur = { ligne: number; messages: string[] };

export type ResultatLecture =
  | { ok: false; message: string }
  | {
      ok: true;
      valides: LigneValide[];
      erreurs: LigneEnErreur[];
      colonnesIgnorees: string[];
    };

export function lireFacturesCsv(
  texte: string,
  options: OptionsLecture
): ResultatLecture {
  const csv = parserCsv(texte);
  if (!csv.ok) return csv;

  if (csv.lignes.length === 0) {
    return { ok: false, message: "Le fichier est vide." };
  }
  const [entete, ...donnees] = csv.lignes;
  if (donnees.length === 0) {
    return {
      ok: false,
      message:
        "Le fichier ne contient que la ligne de titres : aucune facture à importer.",
    };
  }
  if (donnees.length > MAX_LIGNES) {
    return {
      ok: false,
      message: `Le fichier contient plus de ${MAX_LIGNES} lignes. Découpez-le en plusieurs fichiers.`,
    };
  }

  const colonnes = new Map<Champ, number>();
  const ignorees: string[] = [];
  entete.cellules.forEach((cellule, index) => {
    const champ = CHAMP_PAR_ENTETE.get(normaliserEntete(cellule));
    if (champ && !colonnes.has(champ)) {
      colonnes.set(champ, index);
    } else if (cellule.trim() !== "") {
      ignorees.push(cellule.trim());
    }
  });

  const obligatoires: Champ[] = ["contactName", "number", "amount", "dueDate"];
  const manquantes = obligatoires.filter((c) => !colonnes.has(c));
  if (manquantes.length > 0) {
    return {
      ok: false,
      message: `Colonne(s) introuvable(s) : ${manquantes
        .map((c) => LIBELLES[c])
        .join(", ")}.`,
    };
  }
  if (!colonnes.has("direction") && options.directionParDefaut === null) {
    return {
      ok: false,
      message:
        "Précisez s’il s’agit de factures à encaisser ou à payer : le fichier n’a pas de colonne « Type ».",
    };
  }

  const valides: LigneValide[] = [];
  const erreurs: LigneEnErreur[] = [];
  const dejaVues = new Map<string, number>();

  for (const ligne of donnees) {
    const lire = (champ: Champ): string => {
      const index = colonnes.get(champ);
      return index === undefined ? "" : (ligne.cellules[index] ?? "").trim();
    };
    const messages: string[] = [];

    let direction: Direction | null = options.directionParDefaut;
    if (colonnes.has("direction")) {
      const brute = lire("direction");
      if (brute === "" && options.directionParDefaut !== null) {
        direction = options.directionParDefaut;
      } else {
        direction = lireDirection(brute);
        if (direction === null) {
          messages.push("Type : indiquez « à encaisser » ou « à payer ».");
        }
      }
    }

    const echeance = lire("dueDate");
    const emission = lire("issueDate");
    const validation = validateInvoiceInput({
      direction: direction ?? "",
      contactName: lire("contactName"),
      contactEmail: lire("contactEmail"),
      number: lire("number"),
      amount: lire("amount"),
      dueDate: normaliserDate(echeance) ?? echeance,
      issueDate: normaliserDate(emission) ?? emission,
    });

    if (!validation.ok) {
      for (const [champ, message] of Object.entries(validation.errors)) {
        if (champ === "direction" || !message) continue;
        messages.push(`${LIBELLES[champ as Champ]} : ${message}`);
      }
    }

    if (validation.ok && messages.length === 0) {
      const v = validation.value;
      const cle = `${v.direction}|${v.contactName.toLowerCase()}|${v.number.toLowerCase()}`;
      const premiere = dejaVues.get(cle);
      if (premiere !== undefined) {
        erreurs.push({
          ligne: ligne.numero,
          messages: [
            `Doublon : même client et même numéro que la ligne ${premiere}.`,
          ],
        });
        continue;
      }
      dejaVues.set(cle, ligne.numero);
      valides.push({ ligne: ligne.numero, valeurs: v });
    } else {
      erreurs.push({ ligne: ligne.numero, messages });
    }
  }

  return { ok: true, valides, erreurs, colonnesIgnorees: ignorees };
}