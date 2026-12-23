import { Icone } from "@/app/icone";
import type { IconeNom } from "@/lib/offre";

export function IconeAccueil({
  nom,
  className = "h-6 w-6",
}: {
  nom: IconeNom | "coche" | "fleche";
  className?: string;
}) {
  return <Icone nom={nom} className={className} />;
}