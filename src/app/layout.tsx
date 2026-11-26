import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorker from "./service-worker";
import BarreNavigation from "./barre-navigation";
import PiedDePage from "./pied-de-page";
import { DESCRIPTION, NOM_PRODUIT } from "@/lib/marque";

export const metadata: Metadata = {
  title: {
    default: NOM_PRODUIT,
    template: `%s · ${NOM_PRODUIT}`,
  },
  description: DESCRIPTION,
  applicationName: NOM_PRODUIT,
  appleWebApp: {
    capable: true,
    title: NOM_PRODUIT,
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0f1f3d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        {children}
        <PiedDePage />
        <BarreNavigation />
        <ServiceWorker />
      </body>
    </html>
  );
}