"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { VERSION_CONDITIONS } from "@/lib/conditions";
import Logo from "../logo";

function traduireErreur(message: string): string {
  const m = message.toLowerCase();
  if (
    m.includes("signups not allowed") ||
    m.includes("signup is disabled") ||
    m.includes("signup_disabled")
  ) {
    return "Les inscriptions sont fermées pour le moment. Écrivez-nous pour demander un accès à l’essai.";
  }
  if (m.includes("rate limit") || m.includes("too many")) {
    return "Trop de tentatives. Attendez quelques minutes avant de réessayer.";
  }
  if (m.includes("already registered")) {
    return "Un compte existe déjà avec cet email. Essayez de vous connecter.";
  }
  if (m.includes("invalid") && m.includes("email")) {
    return "Cette adresse email ne semble pas valide.";
  }
  if (m.includes("password")) {
    return "Ce mot de passe n'est pas accepté. Choisissez-en un plus long.";
  }
  return "Une erreur est survenue. Veuillez réessayer dans un instant.";
}

export default function InscriptionPage() {
  const router = useRouter();
  const [entreprise, setEntreprise] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);
  const [accepte, setAccepte] = useState(false);
  const [emailEnvoye, setEmailEnvoye] = useState(false);

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur("");

    if (entreprise.trim().length < 2) {
      setErreur("Indiquez le nom de votre entreprise.");
      return;
    }
    if (motDePasse.length < 8) {
      setErreur("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    if (!accepte) {
      setErreur("Vous devez accepter les conditions d’utilisation pour créer un compte.");
      return;
    }

    setChargement(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: motDePasse,
      options: {
        data: {
          company_name: entreprise.trim(),
          accepted_terms: true,
          terms_version: VERSION_CONDITIONS,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setChargement(false);

    if (error) {
      setErreur(traduireErreur(error.message));
      return;
    }

    // Si la confirmation par email est désactivée, l'utilisateur est
    // déjà connecté : on l'envoie directement à l'accueil.
    if (data.session) {
      router.push("/");
      router.refresh();
      return;
    }

    setEmailEnvoye(true);
  }

  const champ =
    "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0f1f3d] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30";

  if (emailEnvoye) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
            ✓
          </div>
          <h1 className="text-2xl font-bold text-[#0f1f3d]">
            Vérifiez votre boîte mail
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Nous avons envoyé un lien de confirmation à{" "}
            <strong className="text-[#0f1f3d]">{email.trim()}</strong>. Cliquez
            dessus pour activer votre compte.
          </p>
          <p className="mt-3 text-sm text-slate-500">
            Rien reçu ? Regardez dans vos courriers indésirables.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm">
        <Logo className="mb-5" />
        <h1 className="text-2xl font-bold text-[#0f1f3d]">Créer mon compte</h1>
        <p className="mt-2 text-base text-slate-600">
          Gratuit pendant la phase de test. Moins d&apos;une minute.
        </p>

        <form onSubmit={envoyer} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="entreprise"
              className="mb-1 block text-sm font-semibold text-[#0f1f3d]"
            >
              Nom de votre entreprise
            </label>
            <input
              id="entreprise"
              type="text"
              required
              autoComplete="organization"
              value={entreprise}
              onChange={(e) => setEntreprise(e.target.value)}
              placeholder="Ex. Dupont Plomberie"
              className={champ}
            />
          </div>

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
              Mot de passe (8 caractères minimum)
            </label>
            <input
              id="motdepasse"
              type="password"
              required
              autoComplete="new-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className={champ}
            />
          </div>

          <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-slate-300 px-4 py-3 text-base text-[#0f1f3d] has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
            <input
              type="checkbox"
              checked={accepte}
              onChange={(e) => setAccepte(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-emerald-600"
            />
            <span>
              J’ai lu et j’accepte les{" "}
              <Link
                href="/conditions"
                target="_blank"
                className="font-semibold text-emerald-700 underline"
              >
                conditions d’utilisation
              </Link>{" "}
              et la{" "}
              <Link
                href="/confidentialite"
                target="_blank"
                className="font-semibold text-emerald-700 underline"
              >
                politique de confidentialité
              </Link>
              .
            </span>
          </label>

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
            {chargement ? "Création en cours..." : "Créer mon compte"}
          </button>
        </form>

        <p className="mt-6 text-center text-base text-slate-600">
          Déjà un compte ?{" "}
          <Link
            href="/connexion"
            className="font-semibold text-emerald-700 underline"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </main>
  );
}