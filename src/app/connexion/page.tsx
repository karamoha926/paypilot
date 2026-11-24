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
    "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0f1f3d] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
        <Logo className="mb-5" />
        <h1 className="text-2xl font-bold text-[#0f1f3d]">Me connecter</h1>
        <p className="mt-2 text-base text-slate-600">
          Retrouvez vos factures et vos relances.
        </p>

        <form onSubmit={envoyer} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-semibold text-[#0f1f3d]"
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
              className="mb-1 block text-sm font-semibold text-[#0f1f3d]"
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
              className="rounded-xl bg-red-50 px-4 py-3 text-base text-red-700"
            >
              {erreur}
            </p>
          )}

          <button
            type="submit"
            disabled={chargement}
            className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {chargement ? "Connexion en cours..." : "Me connecter"}
          </button>
        </form>

        <p className="mt-6 text-center text-base text-slate-600">
          Pas encore de compte ?{" "}
          <Link
            href="/inscription"
            className="font-semibold text-emerald-700 underline"
          >
            Créer mon compte
          </Link>
        </p>
      </div>
    </main>
  );
}