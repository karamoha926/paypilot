import Link from "next/link";
import { Icone, type NomIcone } from "@/app/icone";
import type { ReactNode } from "react";
import { formatCents } from "@/lib/money";
import { libelleRetard } from "@/lib/invoices/dates";
import { formatDateFr, libelleEcheance } from "@/lib/invoices/affichage";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import type { ElementARelancer, ElementReprise } from "@/lib/reminders/liste";
import type {
  Action,
  ClientEnRetard,
  EcheanceProche,
  FactureRecente,
} from "@/lib/dashboard/situation";

const CARTE = "rounded-2xl bg-surface p-5 shadow-sm";
const TITRE = "text-xl font-bold text-ink";
const LIEN_BAS =
  "mt-4 inline-flex min-h-11 items-center text-base font-semibold text-brand-text underline";
export const BOUTON_PRINCIPAL =
  "inline-flex h-12 items-center justify-center rounded-xl bg-brand px-5 text-base font-semibold text-white hover:bg-brand-hover";
export const BOUTON_SECONDAIRE =
  "inline-flex h-12 items-center justify-center rounded-xl border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-canvas";

/* ------------------------------ Cartes de chiffres ------------------------------ */

type Ton = "neutre" | "danger" | "brand" | "warning";
const TON: Record<Ton, string> = {
  neutre: "text-ink",
  danger: "text-danger",
  brand: "text-brand-text",
  warning: "text-warning",
};

const FOND_ICONE: Record<Ton, string> = {
  neutre: "bg-subtle text-muted",
  danger: "bg-danger-soft text-danger",
  brand: "bg-brand-soft text-brand-text",
  warning: "bg-warning-soft text-warning",
};

export function CarteChiffre({
  libelle,
  detail,
  href,
  icone,
  ton = "neutre",
  children,
}: {
  libelle: string;
  detail?: string;
  href?: string;
  icone?: NomIcone;
  ton?: Ton;
  children: ReactNode;
}) {
  const contenu = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted">{libelle}</p>
        {icone ? (
          <span
            aria-hidden="true"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${FOND_ICONE[ton]}`}
          >
            <Icone nom={icone} className="h-4 w-4" />
          </span>
        ) : null}
      </div>
      <p className={`mt-1 text-lg font-bold tracking-tight sm:text-2xl ${TON[ton]}`}>
        {children}
      </p>
      {detail ? <p className="mt-1 text-xs text-faint sm:text-sm">{detail}</p> : null}
    </>
  );
  const base = "block min-w-0 rounded-2xl bg-surface p-4 shadow-sm sm:p-5";
  if (href) {
    return (
      <Link href={href} className={`${base} transition-shadow hover:shadow-md`}>
        {contenu}
      </Link>
    );
  }
  return <div className={base}>{contenu}</div>;
}

/* ------------------------------ Actions importantes ------------------------------ */

const STYLE_NIVEAU: Record<Action["niveau"], string> = {
  urgent: "border-danger-line bg-danger-soft",
  important: "border-warning-line bg-warning-soft",
  info: "border-line bg-surface",
};

export function BlocActions({ actions }: { actions: Action[] }) {
  return (
    <section className={CARTE}>
      <h2 className={TITRE}>Actions importantes</h2>
      {actions.length === 0 ? (
        <p className="mt-3 text-base text-brand-text">✓ Rien d’urgent aujourd’hui.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {actions.map((a) => (
            <li key={a.id} className={`rounded-xl border p-4 ${STYLE_NIVEAU[a.niveau]}`}>
              <p className="text-base font-semibold text-ink">{a.titre}</p>
              <p className="mt-1 text-sm text-muted">{a.detail}</p>
              <Link
                href={a.href}
                className="mt-1 inline-flex min-h-11 items-center text-base font-semibold text-brand-text underline"
              >
                {a.libelleLien}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ------------------------------ Relances ------------------------------ */

const MAX_RELANCES = 5;

export function BlocRelances({
  aRelancer,
  reprises,
}: {
  aRelancer: ElementARelancer[];
  reprises: ElementReprise[];
}) {
  return (
    <div id="relances" className="space-y-5">
      <section className={CARTE}>
        <h2 className={TITRE}>À relancer aujourd’hui</h2>
        <p className="mt-1 text-sm text-muted">
          Aucun message ne part sans votre confirmation.
        </p>
        {aRelancer.length === 0 ? (
          <p className="mt-4 text-base text-muted">
            Aucune relance à valider pour le moment.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {aRelancer.slice(0, MAX_RELANCES).map((r) => (
              <li
                key={r.reminderId}
                className={`rounded-xl border p-4 ${
                  r.enRetard
                    ? "border-danger-line bg-danger-soft"
                    : "border-line bg-surface"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">{r.nom}</p>
                    <p className="text-sm text-muted">Facture {r.numero}</p>
                  </div>
                  <p className="shrink-0 text-base font-bold text-ink">
                    {formatCents(r.montantCents)}
                  </p>
                </div>
                <p
                  className={`mt-2 text-sm ${
                    r.enRetard ? "font-semibold text-danger" : "text-muted"
                  }`}
                >
                  {LIBELLES_PALIERS[r.step]} · {r.libelle}
                </p>
                <Link
                  href={`/factures/relance?facture=${r.invoiceId}`}
                  className={`${BOUTON_PRINCIPAL} mt-3 w-full`}
                >
                  Voir et envoyer
                </Link>
              </li>
            ))}
          </ul>
        )}
        {aRelancer.length > MAX_RELANCES && (
          <p className="mt-3 text-sm text-muted">
            … et {aRelancer.length - MAX_RELANCES} autre
            {aRelancer.length - MAX_RELANCES > 1 ? "s" : ""} dans « Voir mes
            factures ».
          </p>
        )}
      </section>

      {reprises.length > 0 && (
        <section className="rounded-2xl border border-warning-line bg-warning-soft p-5">
          <h2 className={TITRE}>À reprendre vous-même</h2>
          <p className="mt-1 text-sm text-body">
            Ces factures ont 45 jours de retard ou plus. Les relances
            automatiques sont arrêtées : le mieux est de contacter directement
            le client.
          </p>
          <ul className="mt-3 space-y-3">
            {reprises.slice(0, MAX_RELANCES).map((r) => (
              <li
                key={r.reminderId}
                className="rounded-xl border border-warning-line bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-ink">{r.nom}</p>
                    <p className="text-sm text-muted">Facture {r.numero}</p>
                  </div>
                  <p className="shrink-0 text-base font-bold text-ink">
                    {formatCents(r.montantCents)}
                  </p>
                </div>
                <p className="mt-2 text-sm font-semibold text-warning">
                  {libelleRetard(r.joursDeRetard)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ------------------------------ Clients en retard ------------------------------ */

export function BlocClientsEnRetard({ clients }: { clients: ClientEnRetard[] }) {
  return (
    <section className={CARTE}>
      <h2 className={TITRE}>Clients en retard de paiement</h2>
      {clients.length === 0 ? (
        <p className="mt-3 text-base text-brand-text">✓ Aucun client en retard.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {clients.slice(0, 5).map((c) => (
            <li key={c.contactId} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink">{c.nom}</p>
                <p className="text-sm text-muted">
                  {c.factures > 1 ? `${c.factures} factures · jusqu’à ` : "1 facture · "}
                  {libelleRetard(c.joursMax)}
                </p>
                {c.sansEmail && (
                  <p className="mt-1 inline-flex rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                    Sans adresse email
                  </p>
                )}
              </div>
              <p className="shrink-0 text-base font-bold text-danger">
                {formatCents(c.totalCents)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {clients.length > 5 && (
        <p className="text-sm text-muted">… et {clients.length - 5} autre
          {clients.length - 5 > 1 ? "s" : ""}.</p>
      )}
      <Link href="/factures" className={LIEN_BAS}>
        Voir toutes mes factures
      </Link>
    </section>
  );
}

/* ------------------------------ Prochaines échéances ------------------------------ */

export function BlocEcheances({ echeances }: { echeances: EcheanceProche[] }) {
  return (
    <section id="echeances" className={CARTE}>
      <h2 className={TITRE}>Prochaines échéances</h2>
      {echeances.length === 0 ? (
        <p className="mt-3 text-base text-muted">Aucune échéance à venir.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {echeances.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink">{e.nom}</p>
                <p className="text-sm text-muted">
                  Facture {e.numero} · {formatDateFr(e.dueDate)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-base font-bold text-ink">{formatCents(e.montantCents)}</p>
                <p className="text-sm text-muted">
                  {libelleEcheance({ state: "a_venir", daysUntilDue: e.jours })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ------------------------------ Dernières factures ------------------------------ */

export function BlocDernieresFactures({ factures }: { factures: FactureRecente[] }) {
  return (
    <section className={CARTE}>
      <h2 className={TITRE}>Dernières factures ajoutées</h2>
      <ul className="mt-2 divide-y divide-line">
        {factures.map((f) => (
          <li key={f.id}>
            <Link
              href={`/factures/historique?facture=${f.id}`}
              className="flex items-start justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink">{f.nom}</p>
                <p className="text-sm text-muted">
                  <span className="mr-2 rounded-full bg-subtle px-2 py-0.5 text-xs font-semibold text-muted">
                    {f.direction === "a_encaisser" ? "Client" : "Fournisseur"}
                  </span>
                  Facture {f.numero}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-base font-bold text-ink">{formatCents(f.montantCents)}</p>
                <p
                  className={`text-sm ${
                    f.etat === "payee"
                      ? "text-brand-text"
                      : f.etat === "en_retard"
                        ? "font-semibold text-danger"
                        : "text-muted"
                  }`}
                >
                  {f.libelle}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------ Guide de démarrage ------------------------------ */

const ETAPES_GUIDE = [
  {
    titre: "Ajoutez votre première facture",
    texte:
      "Saisissez-la en quelques clics, ou importez plusieurs factures d’un coup depuis un fichier CSV (par exemple exporté d’Excel).",
    liens: [
      { href: "/factures/nouvelle", libelle: "Ajouter une facture", principal: true },
      { href: "/factures/import", libelle: "Importer un fichier CSV", principal: false },
    ],
  },
  {
    titre: "Relisez vos messages de relance",
    texte:
      "Paypilot propose des textes courtois pour chaque étape. Adaptez-les à votre façon d’écrire, et désactivez ceux dont vous ne voulez pas.",
    liens: [
      { href: "/parametres/relances", libelle: "Voir mes messages", principal: false },
    ],
  },
  {
    titre: "Laissez Paypilot préparer, vous validez",
    texte:
      "Chaque matin, Paypilot repère les retards et prépare les relances utiles. Vous les relisez et vous confirmez : rien ne part sans votre accord.",
    liens: [
      { href: "/parametres/matin", libelle: "Que fait Paypilot chaque matin ?", principal: false },
    ],
  },
] as const;

export function GuideDemarrage() {
  return (
    <section className={`${CARTE} mx-auto w-full max-w-3xl`}>
      <h2 className="text-2xl font-bold text-ink">Bienvenue sur Paypilot</h2>
      <p className="mt-1 text-base text-muted">
        Trois étapes pour bien démarrer.
      </p>
      <ol className="mt-5 space-y-4">
        {ETAPES_GUIDE.map((etape, i) => (
          <li key={etape.titre} className="flex gap-4 rounded-xl border border-line p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-base font-bold text-white">
              {i + 1}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-ink">{etape.titre}</h3>
              <p className="mt-1 text-base text-muted">{etape.texte}</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                {etape.liens.map((lien) => (
                  <Link
                    key={lien.href}
                    href={lien.href}
                    className={lien.principal ? BOUTON_PRINCIPAL : BOUTON_SECONDAIRE}
                  >
                    {lien.libelle}
                  </Link>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ------------------------------ Chargement ------------------------------ */

export function SqueletteTableau() {
  return (
    <div role="status" aria-label="Chargement en cours" className="space-y-5">
      <div className="squelette h-10 w-2/3 rounded-xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="squelette h-24 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="squelette h-64 rounded-2xl lg:col-span-2" />
        <div className="squelette h-64 rounded-2xl" />
      </div>
    </div>
  );
}