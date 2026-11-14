/**
 * Lecture d'un fichier CSV : fonctions pures, sans dépendance.
 * Gère les guillemets, les séparateurs ; , et tabulation, et les retours
 * à la ligne de Windows. Ne connaît rien aux factures.
 */

export type LigneCsv = {
  /** Numéro de la ligne dans le fichier (la première ligne vaut 1). */
  numero: number;
  cellules: string[];
};

export type ResultatCsv =
  | { ok: true; delimiteur: string; lignes: LigneCsv[] }
  | { ok: false; message: string };

/**
 * Décode les octets d'un fichier : UTF-8 d'abord, puis, si le fichier n'est
 * pas de l'UTF-8 valide (cas d'Excel sous Windows), Windows-1252.
 */
export function decoderCsv(octets: Uint8Array): string {
  let texte: string;
  try {
    texte = new TextDecoder("utf-8", { fatal: true }).decode(octets);
  } catch {
    texte = new TextDecoder("windows-1252").decode(octets);
  }
  return texte.replace(/^\uFEFF/, "");
}

/** Choisit le séparateur le plus fréquent sur la première ligne non vide. */
function detecterDelimiteur(texte: string): string {
  const compteurs: Record<string, number> = { ";": 0, ",": 0, "\t": 0 };
  let enGuillemets = false;

  for (const c of texte) {
    if (c === '"') {
      enGuillemets = !enGuillemets;
    } else if (!enGuillemets) {
      if (c === "\n" || c === "\r") {
        if (Object.values(compteurs).some((n) => n > 0)) break;
      } else if (c in compteurs) {
        compteurs[c] += 1;
      }
    }
  }

  let choisi = ";";
  let meilleur = 0;
  for (const candidat of [";", ",", "\t"]) {
    if (compteurs[candidat] > meilleur) {
      meilleur = compteurs[candidat];
      choisi = candidat;
    }
  }
  return choisi;
}

export function parserCsv(texte: string): ResultatCsv {
  const delimiteur = detecterDelimiteur(texte);
  const lignes: LigneCsv[] = [];

  let cellules: string[] = [];
  let cellule = "";
  let enGuillemets = false;
  let numero = 1;

  const finirCellule = () => {
    cellules.push(cellule);
    cellule = "";
  };
  const finirLigne = () => {
    finirCellule();
    // Les lignes entièrement vides sont ignorées, mais comptées dans la numérotation.
    if (cellules.some((c) => c.trim() !== "")) {
      lignes.push({ numero, cellules });
    }
    cellules = [];
    numero += 1;
  };

  let i = 0;
  while (i < texte.length) {
    const c = texte[i];

    if (enGuillemets) {
      if (c === '"') {
        if (texte[i + 1] === '"') {
          cellule += '"';
          i += 2;
        } else {
          enGuillemets = false;
          i += 1;
        }
      } else {
        cellule += c;
        i += 1;
      }
      continue;
    }

    if (c === '"' && cellule === "") {
      enGuillemets = true;
      i += 1;
    } else if (c === delimiteur) {
      finirCellule();
      i += 1;
    } else if (c === "\r") {
      if (texte[i + 1] === "\n") i += 1;
      finirLigne();
      i += 1;
    } else if (c === "\n") {
      finirLigne();
      i += 1;
    } else {
      cellule += c;
      i += 1;
    }
  }

  if (enGuillemets) {
    return {
      ok: false,
      message: "Fichier mal formé : un guillemet n’est pas refermé.",
    };
  }
  if (cellule !== "" || cellules.length > 0) {
    finirLigne();
  }

  return { ok: true, delimiteur, lignes };
}