import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import ServiceWorker from "./service-worker";
import NavigationServeur from "./navigation/navigation-serveur";
import PiedDePage from "./pied-de-page";
import { DESCRIPTION, NOM_PRODUIT } from "@/lib/marque";
import { construireScriptTheme } from "@/lib/theme";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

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
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: construireScriptTheme() }} />
      </head>
      <body>
        {children}
        <PiedDePage />
        <Suspense fallback={null}>
          <NavigationServeur />
        </Suspense>
        <ServiceWorker />
      </body>
    </html>
  );
}