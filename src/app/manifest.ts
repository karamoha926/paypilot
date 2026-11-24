import type { MetadataRoute } from "next";
import { DESCRIPTION, NOM_PRODUIT } from "@/lib/marque";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${NOM_PRODUIT} : relances de factures`,
    short_name: NOM_PRODUIT,
    description: DESCRIPTION,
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