/**
 * Fait disparaître une carte en douceur : elle glisse, se fond et se replie,
 * avant que la liste ne soit mise à jour par le serveur.
 * Sans effet pour les personnes qui ont demandé moins de mouvement.
 */
export function sortieDouce(element: HTMLElement | null): void {
  if (!element) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  element.dataset.sortie = "1";
  element.style.height = `${element.offsetHeight}px`;
  element.style.overflow = "hidden";
  element.style.transition =
    "height 0.3s ease, opacity 0.25s ease, transform 0.3s ease, margin 0.3s ease, padding 0.3s ease, border-width 0.3s ease";

  // Le navigateur doit d'abord enregistrer la hauteur de départ.
  requestAnimationFrame(() => {
    element.style.height = "0px";
    element.style.opacity = "0";
    element.style.transform = "translateX(16px)";
    element.style.marginTop = "0px";
    element.style.marginBottom = "0px";
    element.style.paddingTop = "0px";
    element.style.paddingBottom = "0px";
    element.style.borderWidth = "0px";
  });
}

/** En cas d'échec : la carte revient à sa place. */
export function annulerSortie(element: HTMLElement | null): void {
  if (!element || element.dataset.sortie !== "1") return;
  delete element.dataset.sortie;
  element.removeAttribute("style");
}