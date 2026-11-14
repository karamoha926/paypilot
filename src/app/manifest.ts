import type { MetadataRoute } from "next";

// Nom provisoire : à remplacer quand le produit aura son vrai nom.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Relances de factures",
    short_name: "Relances",
    description:
      "Suivez vos factures et récupérez vos impayés sans relancer vous-même.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#0f1f3d",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}