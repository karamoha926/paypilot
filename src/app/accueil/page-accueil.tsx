import Link from "next/link";
import type { ReactNode } from "react";
import Logo from "@/app/logo";
import { EDITEUR } from "@/lib/legal";
import { NOM_PRODUIT } from "@/lib/marque";
import { formatCents } from "@/lib/money";
import { libelleRetard } from "@/lib/invoices/dates";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import { MODELES_PAR_DEFAUT, rendreEmail } from "@/lib/reminders/modeles";
import {
  ACCES_ESSAI,
  DEMO,
  ETAPES,
  FAQ,
  FONCTIONNALITES,
  HERO,
  ID,
  PLANS,
  ctaPrincipal,
} from "@/lib/offre";
import ApercuTableau from "./apercu-tableau";
import Demonstration from "./demonstration";
import EnTete from "./en-tete";
import { IconeAccueil } from "./icones-accueil";
import Revelation from "./revelation";

const BTN_PRINCIPAL =
  "inline-flex h-14 items-center justify-center rounded-xl bg-emerald-600 px-7 text-lg font-semibold text-white shadow-lg shadow-emerald-600/25 transition-colors hover:bg-emerald-700";
const BTN_SECONDAIRE =
  "inline-flex h-14 items-center justify-center rounded-xl border border-slate-300 bg-white px-7 text-lg font-semibold text-[#0f1f3d] transition-colors hover:bg-slate-50";
const TITRE_SECTION =
  "text-3xl font-extrabold tracking-tight text-[#0f1f3d] sm:text-4xl";
const SOUS_TITRE = "mt-3 text-lg text-slate-600";
const LIEN_PIED = "inline-flex min-h-11 items-center text-slate-600 hover:text-[#0f1f3d] hover:underline";

function Cta({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

export default function PageAccueil() {
  const cta = ctaPrincipal(ACCES_ESSAI, EDITEUR.email);

  // Le message de la démonstration est le vrai modèle par défaut, rempli avec des données fictives.
  const exemple = DEMO.factures[1];
  const courriel = rendreEmail(MODELES_PAR_DEFAUT.j_plus_15, {
    client: exemple.nom,
    montantCents: exemple.montantCents,
    numero: exemple.numero,
    dueDate: "2026-11-12",
    entreprise: DEMO.entreprise,
  });
  const facturesDemo = DEMO.factures.map((f) => ({
    id: f.id,
    nom: f.nom,
    numero: f.numero,
    montant: formatCents(f.montantCents),
    palier: LIBELLES_PALIERS[f.palier],
    retard: libelleRetard(f.joursDeRetard),
  }));

  const reassurance =
    ACCES_ESSAI === "inscription"
      ? "Gratuit pendant la phase de test · Sans carte bancaire"
      : "Essai gratuit sur invitation · Sans carte bancaire";
  const contactEmail = EDITEUR.email.trim();

  return (
    <div className="page-accueil bg-white text-[#0f1f3d]">
      <EnTete cta={cta} />

      <main>
        {/* ------------------------------ HÉROS ------------------------------ */}
        <section
          id={ID.haut}
          className="relative overflow-hidden bg-gradient-to-b from-emerald-50 via-white to-white"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-12 lg:grid-cols-2 lg:pt-20">
            <div>
              <p className="hero-anim inline-flex rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800">
                {HERO.badge}
              </p>
              <h1 className="hero-anim hero-anim-2 mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                {HERO.titreDebut}
                <span className="text-emerald-600">{HERO.titreAccent}</span>
              </h1>
              <p className="hero-anim hero-anim-3 mt-6 max-w-xl text-lg text-slate-600 sm:text-xl">
                {HERO.sousTitre}
              </p>
              <div className="hero-anim hero-anim-4 mt-8 flex flex-col gap-3 sm:flex-row">
                <Cta href={cta.href} className={BTN_PRINCIPAL}>
                  {cta.libelle}
                </Cta>
                <a href={`#${ID.demonstration}`} className={BTN_SECONDAIRE}>
                  Voir une démonstration
                </a>
              </div>
              <p className="hero-anim hero-anim-4 mt-3 text-sm text-slate-500">
                {reassurance}
              </p>
              <ul className="hero-anim hero-anim-5 mt-8 space-y-2">
                {HERO.pastilles.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-base text-slate-700">
                    <IconeAccueil
                      nom="coche"
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                    />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <div className="hero-anim hero-anim-4">
              <ApercuTableau />
            </div>
          </div>
        </section>

        {/* --------------------------- DÉMONSTRATION --------------------------- */}
        <section id={ID.demonstration} className="bg-slate-50 py-20">
          <div className="mx-auto max-w-6xl px-4">
            <Revelation className="mx-auto max-w-2xl text-center">
              <h2 className={TITRE_SECTION}>Voyez comment ça se passe</h2>
              <p className={SOUS_TITRE}>
                Trois moments, du matin à l’envoi. Cliquez sur les onglets.
              </p>
            </Revelation>
            <Revelation className="mt-10" delai={100}>
              <Demonstration
                entreprise={DEMO.entreprise}
                factures={facturesDemo}
                destinataire={`compta@${exemple.nom.toLowerCase().replace(/[^a-z]/g, "")}.exemple`}
                objet={courriel.subject}
                message={courriel.text}
              />
            </Revelation>
          </div>
        </section>

        {/* ------------------------- FONCTIONNALITÉS ------------------------- */}
        <section id={ID.fonctionnalites} className="py-20">
          <div className="mx-auto max-w-6xl px-4">
            <Revelation className="mx-auto max-w-2xl text-center">
              <h2 className={TITRE_SECTION}>Tout ce qu’il faut pour être payé à temps</h2>
              <p className={SOUS_TITRE}>
                Un outil simple, pensé pour les petites entreprises qui n’ont pas
                le temps de relancer à la main.
              </p>
            </Revelation>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FONCTIONNALITES.map((f, i) => (
                <li key={f.titre}>
                  <Revelation delai={(i % 3) * 80} className="h-full">
                    <div className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <IconeAccueil nom={f.icone} />
                      </span>
                      <h3 className="mt-4 text-xl font-bold">{f.titre}</h3>
                      <p className="mt-2 text-base text-slate-600">{f.texte}</p>
                    </div>
                  </Revelation>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ------------------------ FONCTIONNEMENT EN 3 ÉTAPES ------------------------ */}
        <section id={ID.fonctionnement} className="bg-[#0f1f3d] py-20 text-white">
          <div className="mx-auto max-w-6xl px-4">
            <Revelation className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Comment ça marche
              </h2>
              <p className="mt-3 text-lg text-slate-300">
                Trois étapes, et vous gardez la main du début à la fin.
              </p>
            </Revelation>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {ETAPES.map((etape, i) => (
                <li key={etape.numero}>
                  <Revelation delai={i * 120} className="h-full">
                    <div className="h-full rounded-2xl bg-white/5 p-7 ring-1 ring-white/10">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-xl font-extrabold text-white">
                        {etape.numero}
                      </span>
                      <h3 className="mt-5 text-xl font-bold">{etape.titre}</h3>
                      <p className="mt-2 text-base text-slate-300">{etape.texte}</p>
                    </div>
                  </Revelation>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------ TARIFS ------------------------------ */}
        <section id={ID.tarifs} className="py-20">
          <div className="mx-auto max-w-5xl px-4">
            <Revelation className="mx-auto max-w-2xl text-center">
              <h2 className={TITRE_SECTION}>Des tarifs simples</h2>
              <p className={SOUS_TITRE}>
                Essayez gratuitement pendant la phase de test. Le tarif ci-dessous
                est celui prévu ensuite.
              </p>
            </Revelation>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {PLANS.map((p, i) => (
                <Revelation key={p.id} delai={i * 100} className="h-full">
                  <div
                    className={`flex h-full flex-col rounded-2xl bg-white p-7 ${
                      p.disponible
                        ? "border-2 border-emerald-600 shadow-xl shadow-emerald-600/10"
                        : "border border-slate-200 shadow-sm"
                    }`}
                  >
                    {p.disponible && (
                      <span className="mb-3 inline-flex w-fit rounded-full bg-emerald-100 px-3 py-1 text-sm font-semibold text-emerald-800">
                        Disponible maintenant
                      </span>
                    )}
                    <h3 className="text-2xl font-bold">{p.nom}</h3>
                    <p className="mt-4 flex flex-wrap items-baseline gap-2">
                      <span className="text-5xl font-extrabold">{p.prix}</span>
                      <span className="text-base text-slate-600">{p.periode}</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-500">{p.mention}</p>
                    <ul className="mt-6 flex-1 space-y-3">
                      {p.points.map((pt) => (
                        <li key={pt} className="flex gap-3 text-base text-slate-700">
                          <IconeAccueil
                            nom="coche"
                            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                          />
                          {pt}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-8">
                      {p.disponible ? (
                        <Cta href={cta.href} className={`${BTN_PRINCIPAL} w-full`}>
                          {cta.libelle}
                        </Cta>
                      ) : (
                        <span className="flex h-14 w-full items-center justify-center rounded-xl bg-slate-100 text-lg font-semibold text-slate-500">
                          Bientôt disponible
                        </span>
                      )}
                    </div>
                  </div>
                </Revelation>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------- FAQ ------------------------------- */}
        <section id={ID.faq} className="bg-slate-50 py-20">
          <div className="mx-auto max-w-3xl px-4">
            <Revelation className="text-center">
              <h2 className={TITRE_SECTION}>Questions fréquentes</h2>
              <p className={SOUS_TITRE}>
                Une autre question ? Écrivez-nous, les coordonnées sont en bas de page.
              </p>
            </Revelation>
            <div className="mt-10 space-y-3">
              {FAQ.map((f) => (
                <details
                  key={f.question}
                  className="group rounded-2xl border border-slate-200 bg-white px-5 open:shadow-sm"
                >
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-lg font-semibold text-[#0f1f3d] [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5 shrink-0 text-slate-500 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="pb-5 text-base text-slate-600">{f.reponse}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* --------------------------- APPEL FINAL --------------------------- */}
        <section className="bg-gradient-to-br from-emerald-600 to-emerald-700 py-16 text-white">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Prêt à ne plus courir après vos paiements ?
            </h2>
            <p className="mt-3 text-lg text-emerald-50">
              Essayez {NOM_PRODUIT} gratuitement : vous gardez le contrôle sur chaque envoi.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Cta
                href={cta.href}
                className="inline-flex h-14 items-center justify-center rounded-xl bg-white px-7 text-lg font-semibold text-emerald-800 shadow-lg hover:bg-emerald-50"
              >
                {cta.libelle}
              </Cta>
              <a
                href={`#${ID.demonstration}`}
                className="inline-flex h-14 items-center justify-center rounded-xl border border-white/60 px-7 text-lg font-semibold text-white hover:bg-white/10"
              >
                Voir une démonstration
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ------------------------------ PIED DE PAGE ------------------------------ */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-base text-slate-600">
              {NOM_PRODUIT} aide les TPE et PME à suivre leurs factures et à
              relancer leurs clients, sans jamais envoyer un message sans leur accord.
            </p>
          </div>
          <nav aria-label="Produit">
            <p className="font-bold">Produit</p>
            <ul className="mt-3">
              <li><a href={`#${ID.fonctionnalites}`} className={LIEN_PIED}>Fonctionnalités</a></li>
              <li><a href={`#${ID.tarifs}`} className={LIEN_PIED}>Tarifs</a></li>
              <li><a href={`#${ID.faq}`} className={LIEN_PIED}>FAQ</a></li>
              <li><Link href="/connexion" className={LIEN_PIED}>Connexion</Link></li>
            </ul>
          </nav>
          <div id={ID.contact}>
            <p className="font-bold">Informations</p>
            <ul className="mt-3">
              <li><Link href="/mentions-legales" className={LIEN_PIED}>Mentions légales</Link></li>
              <li><Link href="/confidentialite" className={LIEN_PIED}>Confidentialité</Link></li>
              <li><Link href="/conditions" className={LIEN_PIED}>Conditions d’utilisation</Link></li>
              <li className="py-2 text-slate-600">
                Contact :{" "}
                {contactEmail !== "" ? (
                  <a href={`mailto:${contactEmail}`} className="font-semibold text-emerald-700 underline">
                    {contactEmail}
                  </a>
                ) : (
                  "bientôt disponible"
                )}
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
          © {NOM_PRODUIT} · Tous droits réservés
          {EDITEUR.denomination.trim() !== "" && <> · Édité par {EDITEUR.denomination}</>}
        </div>
      </footer>
    </div>
  );
}