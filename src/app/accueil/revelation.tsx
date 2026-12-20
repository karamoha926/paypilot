"use client";

import { useEffect, useRef } from "react";

/**
 * Fait apparaître un bloc en douceur quand il entre à l'écran.
 * Sans JavaScript, ou avec "moins de mouvement", le bloc est simplement visible.
 */
export default function Revelation({
  children,
  className = "",
  delai = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delai?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Déjà visible au chargement : rien à faire.
    if (element.getBoundingClientRect().top < window.innerHeight * 0.9) return;

    element.classList.add("rev-cache");
    element.style.transitionDelay = `${delai}ms`;

    const observateur = new IntersectionObserver(
      (entrees) => {
        if (entrees.some((e) => e.isIntersecting)) {
          element.classList.remove("rev-cache");
          observateur.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observateur.observe(element);
    return () => observateur.disconnect();
  }, [delai]);

  return (
    <div ref={ref} className={`rev ${className}`}>
      {children}
    </div>
  );
}