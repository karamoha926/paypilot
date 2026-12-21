import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const racine = process.cwd();
const css = readFileSync(join(racine, "src", "app", "globals.css"), "utf8");

function bloc(motif: RegExp): string {
  const resultat = css.match(motif);
  if (!resultat) throw new Error(`Bloc introuvable dans globals.css : ${motif}`);
  return resultat[1];
}

function noms(texte: string): string[] {
  return [...texte.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]);
}

describe("jetons de couleur", () => {
  const clair = bloc(/:root\s*\{([^}]*)\}/);
  const sombre = bloc(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/);
  const theme = bloc(/@theme inline\s*\{([^}]*)\}/);

  it("chaque couleur du thème existe en clair ET en sombre", () => {
    const utilises = [
      ...theme.matchAll(/--color-[a-z0-9-]+:\s*var\((--[a-z0-9-]+)\)/g),
    ].map((m) => m[1]);
    expect(utilises.length).toBeGreaterThan(20);
    for (const nom of utilises) {
      expect(noms(clair), `clair : ${nom}`).toContain(nom);
      expect(noms(sombre), `sombre : ${nom}`).toContain(nom);
    }
  });

  it("le thème sombre définit exactement les mêmes jetons que le thème clair", () => {
    expect(noms(sombre).sort()).toEqual(noms(clair).sort());
  });
});

/** Couleurs brutes remplacées par des jetons : elles ne doivent plus apparaître. */
const INTERDITS = [
  "text-[#0f1f3d]", "bg-[#0f1f3d]",
  "text-slate-700", "text-slate-600", "text-slate-500", "text-slate-400",
  "bg-white", "bg-white/95", "bg-white/85", "via-white", "to-white",
  "bg-slate-50", "bg-slate-100", "border-slate-200", "border-slate-300", "ring-slate-200",
  "bg-emerald-600", "bg-emerald-700", "border-emerald-600", "accent-emerald-600",
  "ring-emerald-600/30", "text-emerald-600", "text-emerald-700", "text-emerald-800",
  "bg-emerald-50", "bg-emerald-100", "from-emerald-50", "border-emerald-200",
  "text-red-700", "bg-red-50", "border-red-200", "border-red-300", "border-red-500",
  "ring-red-500/30", "bg-red-600", "bg-red-700",
  "text-amber-700", "text-amber-800", "text-amber-900", "bg-amber-50", "bg-amber-100",
  "border-amber-200", "border-amber-300",
];

const AVANT = String.raw`(?<![\w\[\]#/-])`;
const APRES = String.raw`(?![\w\-/\]\[#])`;
const echapper = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function fichiersSource(dossier: string): string[] {
  const resultat: string[] = [];
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) {
      resultat.push(...fichiersSource(chemin));
    } else if (/\.tsx?$/.test(nom) && !/\.test\.tsx?$/.test(nom)) {
      resultat.push(chemin);
    }
  }
  return resultat;
}

describe("cohérence visuelle", () => {
  it("aucune page n'utilise une couleur brute à la place d'un jeton", () => {
    const trouves: string[] = [];
    for (const fichier of fichiersSource(join(racine, "src"))) {
      const texte = readFileSync(fichier, "utf8");
      for (const interdit of INTERDITS) {
        const motif = new RegExp(AVANT + echapper(interdit) + APRES);
        if (motif.test(texte)) trouves.push(`${fichier.replace(racine, "")} : ${interdit}`);
      }
    }
    expect(trouves).toEqual([]);
  });
});