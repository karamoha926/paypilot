"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Logo from "../logo";

function traduireErreur(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "Email ou mot de passe incorrect.";
  }
  if (m.includes("not confirmed")) {
    return "Votre adresse email n'est pas encore confirmée. Cliquez sur le lien reçu par email.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Trop de tentatives. Attendez quelques minutes avant de réessayer.";
  }
  return "Une erreur est survenue. Veuillez réessayer dans un instant.";
}

export default function ConnexionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur("");
    setChargement(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: motDePasse,
    });
    setChargement(false);

    if (error) {
      setErreur(traduireErreur(error.message));
      return;
    }

    router.push("/");
    router.refresh();
  }

  const champ =
    "h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-base text-ink placeholder:text-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30";

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-sm">
        <Logo className="mb-5" />
        <h1 className="text-2xl font-bold text-ink">Me connecter</h1>
        <p className="mt-2 text-base text-muted">
          Retrouvez vos factures et vos relances.
        </p>

        <form onSubmit={envoyer} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Votre adresse email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@entreprise.fr"
              className={champ}
            />
          </div>

          <div>
            <label
              htmlFor="motdepasse"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Mot de passe
            </label>
            <input
              id="motdepasse"
              type="password"
              required
              autoComplete="current-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className={champ}
            />
          </div>

          {erreur && (
            <p
              role="alert"
              className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger"
            >
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="h-12 w-full rounded-xl bg-brand text-base font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {chargement ? "Connexion en cours..." : "Me connecter"}
          </button>
        </form>

        <p className="mt-6 text-center text-base text-muted">
          Pas encore de compte ?{" "}
          <Link
            href="/inscription"
            className="font-semibold text-brand-text underline"
          >
            Créer mon compte
          </Link>
        </p>
      </div>
    </main>
  );
}