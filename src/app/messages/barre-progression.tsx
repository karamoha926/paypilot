"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Etat = "repos" | "charge" | "fin";

/** Une fine barre verte en haut de l'écran pendant un changement de page. */
export default function BarreProgression() {
  const chemin = usePathname();
  const [etat, setEtat] = useState<Etat>("repos");
  const precedent = useRef(chemin);

  useEffect(() => {
    function surClic(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const lien = (e.target as Element | null)?.closest?.("a");
      if (!lien) return;
      if (lien.target && lien.target !== "_self") return;
      if (lien.hasAttribute("download")) return;
      const url = new URL(lien.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      setEtat("charge");
    }
    document.addEventListener("click", surClic);
    return () => document.removeEventListener("click", surClic);
  }, []);

  useEffect(() => {
    if (precedent.current === chemin) return;
    precedent.current = chemin;
    setEtat("fin");
    const minuterie = window.setTimeout(() => setEtat("repos"), 400);
    return () => window.clearTimeout(minuterie);
  }, [chemin]);

  const classe =
    etat === "repos"
      ? "w-0 opacity-0"
      : etat === "charge"
        ? "w-4/5 opacity-100 transition-[width] duration-[8000ms] ease-out"
        : "w-full opacity-0 transition-all duration-300";

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5">
      <div className={`h-full bg-brand motion-reduce:transition-none ${classe}`} />
    </div>
  );
}