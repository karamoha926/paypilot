import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Icone } from "@/app/icone";
import { CadrePage } from "@/app/tableau-de-bord/cadre-page";
import { chargerFactures, exigerUtilisateur } from "@/app/tableau-de-bord/donnees";
import {
  ESSAI_JOURS,
  LIMITE_FACTURES,
  PRIX_MENSUEL_CENTS,
  calculerConsommation,
} from "@/lib/abonnement";
import { pluriel } from "@/lib/dashboard/situation";
import { formatDateFr } from "@/lib/invoices/affichage";
import { todayInParis } from "@/lib/invoices/dates";
import { EDITEUR } from "@/lib/legal";
import { formatCents } from "@/lib/money";

export const metadata: Metadata = { title: "Abonnement" };

const CARTE = "rounded-2xl bg-surface p-5 shadow-sm";
const TITRE = "text-xl font-bold text-ink";
const PUCE_PREVU =
  "rounded-full bg-subtle px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-muted";

const PREVU = [
  {
    titre: "Renouvellement",
    texte:
      "Le prélèvement a lieu chaque mois à la même date. Vous êtes prévenu par email et par notification avant la fin de l’essai, et si un paiement est refusé.",
  },
  {
    titre: "Résiliation",
    texte:
      "Un bouton « Résilier » en un clic, sans appel ni courrier. L’accès reste actif jusqu’à la fin de la période déjà payée.",
  },
  {
    titre: "Moyens de paiement",
    texte:
      "Carte bancaire (CB, Visa, Mastercard). Le prélèvement SEPA pourra venir ensuite.",
  },
] as const;

async function Contenu() {
  await connection();
  await exigerUtilisateur();

  let factures;
  try {
    factures = await chargerFactures();
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
        Impossible de charger cette page. Réessayez dans un instant.
      </p>
    );
  }

  const c = calculerConsommation(factures, todayInParis());
  const email = EDITEUR.email.trim();

  const COULEUR = { ok: "bg-brand", proche: "bg-warning", atteinte: "bg-danger-solid" } as const;
  const MESSAGE = {
    ok: `Il vous resterait ${pluriel(c.reste, "facture")} à ajouter ce mois-ci avec l’offre.`,
    proche: "Vous approchez de la limite de l’offre.",
    atteinte:
      "Avec l’offre, l’ajout de nouvelles factures serait bloqué jusqu’au renouvellement. Les relances des factures déjà enregistrées continueraient.",
  } as const;

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Abonnement</h1>
        <p className="mt-1 text-base text-muted">
          Votre offre, votre consommation de factures et vos moyens de paiement.
        </p>
      </div>

      <section className={`${CARTE} border-l-4 border-brand`}>
        <span className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-text">
          Phase de test
        </span>
        <h2 className="mt-3 text-xl font-bold text-ink">Vous utilisez Paypilot gratuitement</h2>
        <p className="mt-2 text-base text-body">
          Pendant la phase de test, l’accès est gratuit et sans limite de factures. Aucun paiement
          n’est demandé et aucune carte bancaire n’est nécessaire.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={CARTE}>
          <h2 className={TITRE}>L’offre Paypilot</h2>
          <p className="mt-3 flex flex-wrap items-baseline gap-2">
            <span className="text-4xl font-extrabold text-ink">{formatCents(PRIX_MENSUEL_CENTS)}</span>
            <span className="text-base text-muted">par mois</span>
          </p>
          <p className="mt-1 text-sm text-faint">
            Tarif prévu, à confirmer avant le lancement. Le paiement n’est pas encore ouvert.
          </p>
          <ul className="mt-4 space-y-2 text-base text-body">
            {[
              `${ESSAI_JOURS} jours d’essai gratuit à l’ouverture de l’offre payante`,
              `Jusqu’à ${LIMITE_FACTURES} factures ajoutées par mois (clients et fournisseurs)`,
              "Toutes les fonctionnalités : relances préparées chaque matin, notifications, statistiques, export de vos données",
            ].map((ligne) => (
              <li key={ligne} className="flex gap-3">
                <Icone nom="coche" className="mt-0.5 h-5 w-5 shrink-0 text-brand-text" />
                {ligne}
              </li>
            ))}
          </ul>
        </section>

        <section className={CARTE}>
          <h2 className={TITRE}>Votre consommation</h2>
          <p className="mt-1 text-sm text-muted">
            Période : du {formatDateFr(c.debut)} au {formatDateFr(c.fin)}
          </p>
          <p className="mt-4 text-3xl font-extrabold text-ink">
            {c.ajoutees}{" "}
            <span className="text-lg font-semibold text-muted">sur {c.limite} factures</span>
          </p>
          <div
            role="progressbar"
            aria-label="Factures ajoutées ce mois-ci"
            aria-valuemin={0}
            aria-valuemax={c.limite}
            aria-valuenow={Math.min(c.ajoutees, c.limite)}
            className="mt-3 h-3 w-full overflow-hidden rounded-full bg-subtle"
          >
            <div
              className={`h-full rounded-full ${COULEUR[c.niveau]}`}
              style={{ width: `${c.pourcentage}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-body">{MESSAGE[c.niveau]}</p>
          <p className="mt-2 text-xs text-faint">
            Pendant la phase de test, cette limite n’est pas appliquée : elle vous montre ce que
            serait votre consommation avec l’offre. Sont comptées les factures ajoutées (saisies ou
            importées), clients et fournisseurs.
          </p>
        </section>
      </div>

      <section className={CARTE}>
        <h2 className={TITRE}>Prévu au lancement de l’offre payante</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {PREVU.map((p) => (
            <div key={p.titre} className="rounded-xl border border-line p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-ink">{p.titre}</h3>
                <span className={PUCE_PREVU}>Prévu</span>
              </div>
              <p className="mt-2 text-sm text-muted">{p.texte}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={CARTE}>
        <h2 className={TITRE}>Être prévenu du lancement</h2>
        <p className="mt-2 text-base text-body">
          {email !== "" ? (
            <>
              Écrivez-nous pour être prévenu dès l’ouverture de l’offre payante :{" "}
              <a
                href={`mailto:${email}?subject=${encodeURIComponent("Lancement de l’offre Paypilot")}`}
                className="font-semibold text-brand-text underline"
              >
                {email}
              </a>
              .
            </>
          ) : (
            "Les coordonnées de contact seront bientôt disponibles."
          )}
        </p>
        <ul className="mt-3 space-y-1 text-base">
          <li>
            <Link
              href="/parametres/compte"
              className="inline-flex min-h-11 items-center font-semibold text-brand-text underline"
            >
              Exporter mes données
            </Link>
          </li>
          <li>
            <Link
              href="/aide"
              className="inline-flex min-h-11 items-center font-semibold text-brand-text underline"
            >
              Aide et assistance
            </Link>
          </li>
        </ul>
      </section>
    </>
  );
}

export default function Abonnement() {
  return (
    <CadrePage largeur="max-w-4xl">
      <Contenu />
    </CadrePage>
  );
}