"use client";

import { useEffect } from "react";

/** Enregistre le service worker (page "hors connexion") au chargement de l'application. */
export default function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Sans conséquence : l'application fonctionne normalement sans lui.
    });
  }, []);

  return null;
}