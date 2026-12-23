import { Suspense, type ReactNode } from "react";
import { SqueletteTableau } from "./composants";

/** Le cadre commun des pages de l'application : fond, largeur, chargement. */
export function CadrePage({
  children,
  largeur = "max-w-4xl",
}: {
  children: ReactNode;
  largeur?: string;
}) {
  return (
    <main className="min-h-screen bg-canvas px-4 py-6">
      <div className={`mx-auto w-full ${largeur} space-y-5`}>
        <Suspense fallback={<SqueletteTableau />}>{children}</Suspense>
      </div>
    </main>
  );
}