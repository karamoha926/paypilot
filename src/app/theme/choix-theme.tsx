"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  CLE_THEME,
  normaliserChoix,
  resoudreTheme,
  type ChoixTheme,
} from "@/lib/theme";

const ecouteurs = new Set<() => void>();

function abonner(rappel: () => void) {
  ecouteurs.add(rappel);
  window.addEventListener("storage", rappel);
  return () => {
    ecouteurs.delete(rappel);
    window.removeEventListener("storage", rappel);
  };
}

function lire(): ChoixTheme {
  try {
    return normaliserChoix(localStorage.getItem(CLE_THEME));
  } catch {
    return "auto";
  }
}

function lireServeur(): ChoixTheme {
  return "auto";
}

function appliquer(choix: ChoixTheme) {
  const systemeSombre = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = resoudreTheme(choix, systemeSombre);
}

const OPTIONS: { id: ChoixTheme; libelle: string }[] = [
  { id: "clair", libelle: "Clair" },
  { id: "sombre", libelle: "Sombre" },
  { id: "auto", libelle: "Automatique" },
];

export default function ChoixThemeApparence() {
  const choix = useSyncExternalStore(abonner, lire, lireServeur);

  // En mode automatique, l'apparence suit l'appareil quand il change.
  useEffect(() => {
    const requete = window.matchMedia("(prefers-color-scheme: dark)");
    const suivre = () => appliquer(lire());
    requete.addEventListener("change", suivre);
    return () => requete.removeEventListener("change", suivre);
  }, []);

  function choisir(nouveau: ChoixTheme) {
    try {
      if (nouveau === "auto") localStorage.removeItem(CLE_THEME);
      else localStorage.setItem(CLE_THEME, nouveau);
    } catch {
      // Sans conséquence : le choix s'applique à cette visite.
    }
    appliquer(nouveau);
    ecouteurs.forEach((rappel) => rappel());
  }

  return (
    <div role="radiogroup" aria-label="Apparence" className="grid grid-cols-3 gap-2">
      {OPTIONS.map((option) => {
        const actif = choix === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={actif}
            onClick={() => choisir(option.id)}
            className={`h-12 rounded-xl border px-2 text-base font-semibold ${
              actif
                ? "border-brand bg-brand-soft text-brand-text"
                : "border-line-strong bg-surface text-ink hover:bg-canvas"
            }`}
          >
            {option.libelle}
          </button>
        );
      })}
    </div>
  );
}