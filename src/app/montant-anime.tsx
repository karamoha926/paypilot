"use client";

import { useEffect, useState } from "react";
import { formatCents } from "@/lib/money";
import { montantAnime } from "@/lib/animation";

const DUREE_MS = 800;

/**
 * Affiche un montant qui monte de 0 à sa vraie valeur.
 * Les lecteurs d'écran lisent directement le montant final.
 * Sans animation (mouvement réduit), le montant est affiché tout de suite.
 */
export default function MontantAnime({ cents }: { cents: number }) {
  const [pret, setPret] = useState(false);
  const [affiche, setAffiche] = useState(cents);

  useEffect(() => {
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit) {
      setAffiche(cents);
      setPret(true);
      return;
    }

    let image = 0;
    const debut = performance.now();
    setAffiche(0);
    setPret(true);

    const avancer = (maintenant: number) => {
      const progression = (maintenant - debut) / DUREE_MS;
      setAffiche(montantAnime(cents, progression));
      if (progression < 1) image = requestAnimationFrame(avancer);
    };
    image = requestAnimationFrame(avancer);

    return () => cancelAnimationFrame(image);
  }, [cents]);

  return (
    <>
      <span className="sr-only">{formatCents(cents)}</span>
      <span aria-hidden="true" style={{ visibility: pret ? "visible" : "hidden" }}>
        {formatCents(affiche)}
      </span>
    </>
  );
}