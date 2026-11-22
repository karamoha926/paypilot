import type { Metadata, Viewport } from "next";
import "./globals.css";
import ServiceWorker from "./service-worker";
import BarreNavigation from "./barre-navigation";

// Nom provisoire : à remplacer quand le produit aura son vrai nom.
export const metadata: Metadata = {
  title: {
    default: "Relances de factures",
    template: "%s · Relances de factures",
  },
  description:
    "Suivez vos factures et récupérez vos impayés sans relancer vous-même.",
  applicationName: "Relances de factures",
  appleWebApp: {
    capable: true,
    title: "Relances",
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
        <BarreNavigation />
        <ServiceWorker />
      </body>
    </html>
  );
}