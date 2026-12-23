import type { Metadata } from "next";
import { connection } from "next/server";
import { CadrePage } from "@/app/tableau-de-bord/cadre-page";
import { CarteChiffre } from "@/app/tableau-de-bord/composants";
import { chargerFactures, exigerUtilisateur } from "@/app/tableau-de-bord/donnees";
import GraphiqueEncaissements from "@/app/tableau-de-bord/graphique-encaissements";
import { todayInParis } from "@/lib/invoices/dates";
import { formatCents } from "@/lib/money";
import {
  calculerStatistiques,
  calculerToutesLesSeries,
} from "@/lib/dashboard/encaissements";

export const metadata: Metadata = { title: "Statistiques" };

async function Contenu() {
  await connection();
  await exigerUtilisateur();

  let factures;
  try {
    factures = await chargerFactures();
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
        Impossible de charger les statistiques. Réessayez dans un instant.
      </p>
    );
  }

  const aujourdhui = todayInParis();
  const series = calculerToutesLesSeries(factures, aujourdhui);
  const s = calculerStatistiques(factures, aujourdhui);

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Statistiques</h1>
        <p className="mt-1 text-base text-muted">
          Vos encaissements et la façon dont vos clients paient, sur les 12 derniers mois.
        </p>
      </div>

      <GraphiqueEncaissements series={series} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <CarteChiffre libelle="Factures payées" detail="sur 12 mois">
          {s.facturesPayees}
        </CarteChiffre>
        <CarteChiffre libelle="Encaissé" ton="brand" detail="sur 12 mois">
          {formatCents(s.encaisseCents)}
        </CarteChiffre>
        <CarteChiffre
          libelle="Payées dans les délais"
          detail={
            s.tauxDansLesDelais === null
              ? "Pas encore de paiement"
              : `${s.dansLesDelais} sur ${s.facturesPayees}`
          }
        >
          {s.tauxDansLesDelais === null ? "—" : `${s.tauxDansLesDelais} %`}
        </CarteChiffre>
        <CarteChiffre
          libelle="Retard moyen"
          ton={s.retardMoyenJours === null ? "neutre" : "warning"}
          detail="des factures payées en retard"
        >
          {s.retardMoyenJours === null
            ? "—"
            : `${s.retardMoyenJours} jour${s.retardMoyenJours > 1 ? "s" : ""}`}
        </CarteChiffre>
      </div>

      <p className="text-sm text-faint">
        Ces chiffres reposent sur la date à laquelle vous avez marqué chaque facture comme
        payée dans Paypilot, pas sur la date du virement.
      </p>
    </>
  );
}

export default function Statistiques() {
  return (
    <CadrePage largeur="max-w-6xl">
      <Contenu />
    </CadrePage>
  );
}