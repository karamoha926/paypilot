import type { Metadata } from "next";
import Link from "next/link";
import { EDITEUR } from "@/lib/legal";
import { FAQ } from "@/lib/offre";

export const metadata: Metadata = { title: "Aide et assistance" };

const CARTE = "rounded-2xl bg-surface p-5 shadow-sm";
const LIEN = "font-semibold text-brand-text underline";

export default function Aide() {
  const email = EDITEUR.email.trim();

  return (
    <main className="min-h-screen bg-canvas px-4 py-8">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className={CARTE}>
          <h1 className="text-2xl font-bold text-ink">Aide et assistance</h1>
          <p className="mt-1 text-base text-muted">
            Une question, un problème ? Commencez par les réponses ci-dessous.
          </p>
        </div>

        <section className={CARTE}>
          <h2 className="text-xl font-bold text-ink">Nous contacter</h2>
          <p className="mt-2 text-base text-body">
            {email !== "" ? (
              <>
                Écrivez-nous à{" "}
                <a href={`mailto:${email}`} className={LIEN}>
                  {email}
                </a>
                . Indiquez l’adresse email de votre compte et décrivez ce que
                vous voyez à l’écran : une capture d’écran nous aide beaucoup.
              </>
            ) : (
              "Les coordonnées de contact seront bientôt disponibles."
            )}
          </p>
        </section>

        <section className={CARTE}>
          <h2 className="text-xl font-bold text-ink">Questions fréquentes</h2>
          <div className="mt-3 space-y-3">
            {FAQ.map((f) => (
              <details
                key={f.question}
                className="group rounded-xl border border-line px-4"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-left text-base font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5 shrink-0 text-faint transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <p className="pb-4 text-base text-muted">{f.reponse}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={CARTE}>
          <h2 className="text-xl font-bold text-ink">Informations légales</h2>
          <ul className="mt-2 space-y-1 text-base">
            <li>
              <Link href="/conditions" className={`${LIEN} inline-flex min-h-11 items-center`}>
                Conditions d’utilisation
              </Link>
            </li>
            <li>
              <Link href="/confidentialite" className={`${LIEN} inline-flex min-h-11 items-center`}>
                Politique de confidentialité
              </Link>
            </li>
            <li>
              <Link href="/mentions-legales" className={`${LIEN} inline-flex min-h-11 items-center`}>
                Mentions légales
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}