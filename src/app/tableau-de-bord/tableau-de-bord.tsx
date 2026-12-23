import Link from "next/link";
import { connection } from "next/server";
import MontantAnime from "@/app/montant-anime";
import { formatCents } from "@/lib/money";
import { todayInParis } from "@/lib/invoices/dates";
import { formatDateFr, libelleEcheance } from "@/lib/invoices/affichage";
import { construireListes } from "@/lib/reminders/liste";
import {
  calculerSituation,
  construireActions,
  phraseDeSituation,
  pluriel,
} from "@/lib/dashboard/situation";
import { chargerDonneesTableau } from "./donnees";
import { calculerToutesLesSeries } from "@/lib/dashboard/encaissements";
import GraphiqueEncaissements from "./graphique-encaissements";
import {
  BOUTON_PRINCIPAL,
  BOUTON_SECONDAIRE,
  BlocActions,
  BlocClientsEnRetard,
  BlocDernieresFactures,
  BlocEcheances,
  BlocRelances,
  CarteChiffre,
  GuideDemarrage,
} from "./composants";

const formatDateLongue = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function dateDuJour(): string {
  const texte = formatDateLongue.format(new Date());
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

export default async function TableauDeBord({
  userId,
  prenom,
}: {
  userId: string;
  prenom: string | null;
}) {
  // Dépend de l'utilisateur connecté : calculé à chaque visite.
  await connection();

  let donnees;
  try {
    donnees = await chargerDonneesTableau(userId);
  } catch (erreur) {
    console.error(
      "Erreur chargement tableau de bord :",
      erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
    );
    return (
      <p
        role="alert"
        className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
      >
        Impossible de charger votre tableau de bord. Réessayez dans un instant.
      </p>
    );
  }

  const aujourdhui = todayInParis();
  const situation = calculerSituation(donnees.factures, aujourdhui);
  const series = calculerToutesLesSeries(donnees.factures, aujourdhui);
  const { aRelancer, reprises } = construireListes(donnees.relances, aujourdhui);
  const actions = construireActions({
    situation,
    relancesAValider: aRelancer.length,
    reprises: reprises.length,
  });
  const phrase = phraseDeSituation({
    retardCount: situation.retardCount,
    retardCents: situation.retardCents,
    relancesAValider: aRelancer.length,
  });

  const prochaine = situation.prochainesEcheances[0] ?? null;
  const salutation = prenom ? `Bonjour ${prenom}` : "Bonjour";

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-faint">{dateDuJour()}</p>
          <h1 className="mt-1 text-2xl font-bold text-ink sm:text-3xl">
            {salutation} <span aria-hidden="true">&#128075;</span>
          </h1>
          <p className="mt-1 text-base text-muted">
            Voici la situation de {donnees.nomEntreprise} aujourd’hui.
          </p>
          {!situation.vide && (
            <p className="mt-2 max-w-2xl text-base font-medium text-ink">{phrase}</p>
          )}
        </div>
        {!situation.vide && (
          <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
            <Link href="/factures/nouvelle" className={BOUTON_PRINCIPAL}>
              Ajouter une facture
            </Link>
            <Link href="/factures" className={BOUTON_SECONDAIRE}>
              Voir mes factures
            </Link>
          </div>
        )}
      </div>

      {situation.vide ? (
        <GuideDemarrage />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <CarteChiffre
              libelle="Total à encaisser"
              icone="euro"
              href="/factures"
              detail={
                situation.retardCount > 0
                  ? `dont ${formatCents(situation.retardCents)} en retard`
                  : pluriel(situation.aEncaisserCount, "facture") + " en attente"
              }
            >
              <MontantAnime cents={situation.aEncaisserCents} />
            </CarteChiffre>

            <CarteChiffre
              libelle="Factures en retard"
              icone="retard"
              href="/factures"
              ton={situation.retardCount > 0 ? "danger" : "neutre"}
              detail={
                situation.retardCount > 0
                  ? pluriel(situation.retardCount, "facture")
                  : "Aucune en retard"
              }
            >
              <MontantAnime cents={situation.retardCents} />
            </CarteChiffre>

            <CarteChiffre
              libelle="Encaissé ce mois-ci"
              icone="encaisse"
              href="/factures/payees"
              ton="brand"
              detail={`${pluriel(situation.encaisseMoisCount, "facture")} payée${situation.encaisseMoisCount > 1 ? "s" : ""}`}
            >
              <MontantAnime cents={situation.encaisseMoisCents} />
            </CarteChiffre>

            <CarteChiffre
              libelle="Fournisseurs à payer"
              icone="camion"
              href="/factures"
              ton={situation.aPayerRetardCount > 0 ? "warning" : "neutre"}
              detail={
                situation.aPayerRetardCount > 0
                  ? `dont ${formatCents(situation.aPayerRetardCents)} en retard`
                  : situation.aPayerProchaine
                    ? `Prochaine échéance : ${formatDateFr(situation.aPayerProchaine.dueDate)}`
                    : "Rien à payer"
              }
            >
              <MontantAnime cents={situation.aPayerCents} />
            </CarteChiffre>

            <CarteChiffre
              libelle="Factures impayées"
              icone="impayees"
              href="/factures"
              detail={
                situation.retardCount > 0
                  ? `dont ${situation.retardCount} en retard`
                  : "Aucune en retard"
              }
            >
              {situation.aEncaisserCount}
            </CarteChiffre>

            <CarteChiffre
              libelle="Factures payées"
              icone="payees"
              href="/factures/payees"
              detail={`dont ${situation.encaisseMoisCount} ce mois-ci`}
            >
              {situation.payeesCount}
            </CarteChiffre>

            <CarteChiffre
              libelle="Relances à effectuer aujourd’hui"
              icone="envoi"
              href="#relances"
              ton={aRelancer.length > 0 ? "warning" : "neutre"}
              detail={
                reprises.length > 0
                  ? `+ ${reprises.length} à reprendre vous-même`
                  : "Rien ne part sans votre accord"
              }
            >
              {aRelancer.length}
            </CarteChiffre>

            <CarteChiffre
              libelle="Prochaine échéance"
              icone="echeance"
              href="#echeances"
              detail={
                prochaine
                  ? `${formatDateFr(prochaine.dueDate)} · ${prochaine.nom} · ${formatCents(prochaine.montantCents)}`
                  : "Aucune échéance à venir"
              }
            >
              {prochaine
                ? libelleEcheance({ state: "a_venir", daysUntilDue: prochaine.jours })
                : "—"}
            </CarteChiffre>
          </div>

          <GraphiqueEncaissements series={series} />

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <BlocActions actions={actions} />
              <BlocRelances aRelancer={aRelancer} reprises={reprises} />
              <BlocClientsEnRetard clients={situation.clientsEnRetard} />
            </div>
            <div className="space-y-5">
              <BlocEcheances echeances={situation.prochainesEcheances} />
              <BlocDernieresFactures factures={situation.dernieresFactures} />
            </div>
          </div>
        </>
      )}
    </>
  );
}