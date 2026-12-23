import {
  ArrowRight,
  Bell,
  Building2,
  CalendarClock,
  ChartColumn,
  Check,
  ChevronRight,
  CircleCheck,
  CirclePlus,
  Clock,
  CreditCard,
  Euro,
  FileCheck,
  FileClock,
  FileText,
  History,
  House,
  Info,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Mail,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  TriangleAlert,
  Truck,
  Upload,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

/** Toutes les icônes de l'application passent par ici (fichier généré à partir de lucide-react). */
export type NomIcone = "tableau" | "factures" | "clients" | "relances" | "fournisseurs" | "statistiques" | "notifications" | "abonnement" | "parametres" | "aide" | "accueil" | "ajouter" | "reglages" | "deconnexion" | "euro" | "retard" | "encaisse" | "camion" | "impayees" | "payees" | "envoi" | "echeance" | "alerte" | "coche" | "fleche" | "chevron" | "info" | "fermer" | "suivi" | "relance" | "controle" | "reglage" | "import" | "historique" | "mobile" | "recap";

const ICONES: Record<NomIcone, LucideIcon> = {
  tableau: LayoutDashboard,
  factures: FileText,
  clients: Users,
  relances: Send,
  fournisseurs: Building2,
  statistiques: ChartColumn,
  notifications: Bell,
  abonnement: CreditCard,
  parametres: Settings,
  aide: LifeBuoy,
  accueil: House,
  ajouter: CirclePlus,
  reglages: Settings,
  deconnexion: LogOut,
  euro: Euro,
  retard: Clock,
  encaisse: CircleCheck,
  camion: Truck,
  impayees: FileClock,
  payees: FileCheck,
  envoi: Send,
  echeance: CalendarClock,
  alerte: TriangleAlert,
  coche: Check,
  fleche: ArrowRight,
  chevron: ChevronRight,
  info: Info,
  fermer: X,
  suivi: ChartColumn,
  relance: Mail,
  controle: ShieldCheck,
  reglage: SlidersHorizontal,
  import: Upload,
  historique: History,
  mobile: Smartphone,
  recap: Bell,
};

export function Icone({
  nom,
  className = "h-5 w-5",
}: {
  nom: NomIcone;
  className?: string;
}) {
  const Composant = ICONES[nom];
  return <Composant aria-hidden="true" className={className} strokeWidth={2} />;
}