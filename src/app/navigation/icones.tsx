import { Icone } from "@/app/icone";
import type { CleNavigation, OngletMobile } from "@/lib/navigation";

export type NomIcone = CleNavigation | OngletMobile | "deconnexion";

export function IconeNavigation({
  nom,
  className = "h-5 w-5",
}: {
  nom: NomIcone;
  className?: string;
}) {
  return <Icone nom={nom} className={className} />;
}