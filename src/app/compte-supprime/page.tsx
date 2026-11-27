import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Compte supprimé" };

export default function CompteSupprime() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Votre compte a été supprimé
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Vos factures, vos clients, vos relances et vos réglages ont été
          effacés. Merci d’avoir essayé Paypilot.
        </p>
        <Link
          href="/"
          className="mt-6 flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50"
        >
          Retour à l’accueil
        </Link>
      </div>
    </main>
  );
}