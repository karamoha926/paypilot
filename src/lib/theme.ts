/**
 * Choix d'apparence : clair, sombre, ou automatique (suit l'appareil).
 * Le script de démarrage doit rester équivalent à resoudreTheme (un test le vérifie).
 */

export const CLE_THEME = "paypilot-theme";

export type ChoixTheme = "clair" | "sombre" | "auto";
export type ThemeApplique = "light" | "dark";

export function normaliserChoix(valeur: unknown): ChoixTheme {
  return valeur === "clair" || valeur === "sombre" ? valeur : "auto";
}

export function resoudreTheme(choix: ChoixTheme, systemeSombre: boolean): ThemeApplique {
  if (choix === "clair") return "light";
  if (choix === "sombre") return "dark";
  return systemeSombre ? "dark" : "light";
}

/** Script exécuté avant l'affichage de la page, pour éviter un éclair de la mauvaise couleur. */
export function construireScriptTheme(): string {
  return `(function(){try{var c=localStorage.getItem(${JSON.stringify(CLE_THEME)});var s=window.matchMedia("(prefers-color-scheme: dark)").matches;var d=c==="sombre"||(c!=="clair"&&s);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}})();`;
}