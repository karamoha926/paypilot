/*
 * Service worker minimal.
 * Il ne met en mémoire qu'UNE page statique : "Vous êtes hors connexion".
 * Aucune page privée (factures, clients, relances) n'est jamais stockée
 * sur le téléphone : tout le reste passe toujours par le réseau.
 */
const CACHE = "hors-ligne-v1";
const PAGE_HORS_LIGNE = "/hors-ligne.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(PAGE_HORS_LIGNE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cles) =>
        Promise.all(cles.filter((cle) => cle !== CACHE).map((cle) => caches.delete(cle)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  // Seules les ouvertures de page sont concernées ; le reste va directement au réseau.
  if (event.request.mode !== "navigate") return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(PAGE_HORS_LIGNE))
  );
});