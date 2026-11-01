import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatCents } from "@/lib/money";
import { estUuid } from "@/lib/uuid";
import { getInvoiceTiming, todayInParis } from "@/lib/invoices/dates";
import { libelleEcheance } from "@/lib/invoices/affichage";
import { MODELES_PAR_DEFAUT, rendreEmail } from "@/lib/reminders/modeles";
import { LIBELLES_PALIERS, palierSuggere } from "@/lib/reminders/palier";
import { enregistrerEmailClient } from "./actions";

type Contact = { name: string; email: string | null };
type Ligne = {
  id: string;
  direction: string;
  number: string;
  amount_cents: number;
  due_date: string;
  status: string;
  contacts: Contact | Contact[] | null;
};
type Params = Promise<{ facture?: string; erreur?: string }>;

const CARTE = "rounded-2xl bg-white p-5 shadow-sm";
const BOUTON_SECONDAIRE =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-base font-semibold text-[#0f1f3d] hover:bg-slate-50";

function Message({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div className="rounded-2xl bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-[#0f1f3d]">{titre}</h1>
      <p className="mt-3 text-base text-slate-600">{texte}</p>
      <Link href="/factures" className={`${BOUTON_SECONDAIRE} mt-6`}>
        Retour à mes factures
      </Link>
    </div>
  );
}

async function Contenu({ searchParams }: { searchParams: Params }) {
  // Cette page dépend de l'utilisateur connecté : calculée à chaque visite.
  await connection();
  const { facture: idBrut, erreur } = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    redirect("/connexion");
  }

  if (!estUuid(idBrut)) {
    return (
      <Message
        titre="Facture introuvable"
        texte="Cette facture n'existe pas ou ne vous appartient pas."
      />
    );
  }

  const { data } = await supabase
    .from("invoices")
    .select(
      "id, direction, number, amount_cents, due_date, status, contacts(name, email)"
    )
    .eq("id", idBrut)
    .maybeSingle();

  const ligne = data as unknown as Ligne | null;
  if (!ligne) {
    return (
      <Message
        titre="Facture introuvable"
        texte="Cette facture n'existe pas ou ne vous appartient pas."
      />
    );
  }

  if (ligne.direction !== "a_encaisser") {
    return (
      <Message
        titre="Pas de relance pour cette facture"
        texte="Les factures fournisseurs servent à suivre vos échéances : elles ne donnent pas lieu à un email de relance."
      />
    );
  }

  if (ligne.status === "payee") {
    return (
      <Message
        titre="Facture déjà payée"
        texte="Aucune relance n'est possible pour une facture payée."
      />
    );
  }

  const timing = getInvoiceTiming(
    { status: "a_payer", dueDate: ligne.due_date },
    todayInParis()
  );
  const palier = palierSuggere(timing);
  if (!palier) {
    return (
      <Message
        titre="Trop tôt pour relancer"
        texte={`Cette facture arrive à échéance ${libelleEcheance(timing).toLowerCase()}. Un rappel est possible à partir de 3 jours avant l'échéance.`}
      />
    );
  }

  const { data: entreprise } = await supabase
    .from("companies")
    .select("name")
    .eq("owner_id", auth.user.id)
    .maybeSingle();

  const contact = Array.isArray(ligne.contacts) ? ligne.contacts[0] : ligne.contacts;
  const destinataire = contact?.email ?? null;

  const email = rendreEmail(MODELES_PAR_DEFAUT[palier], {
    client: contact?.name ?? "",
    montantCents: ligne.amount_cents,
    numero: ligne.number,
    dueDate: ligne.due_date,
    entreprise: entreprise?.name ?? "Mon entreprise",
  });

  const messageErreur =
    erreur === "email"
      ? "Cette adresse email ne semble pas valide."
      : erreur === "enregistrement"
        ? "L'enregistrement a échoué. Réessayez dans un instant."
        : null;

  return (
    <div className="space-y-5">
      <div className={CARTE}>
        <h1 className="text-2xl font-bold text-[#0f1f3d]">
          Aperçu de la relance
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Facture {ligne.number} · {formatCents(ligne.amount_cents)} ·{" "}
          {libelleEcheance(timing)}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Type de message : {LIBELLES_PALIERS[palier]}
        </p>
      </div>

      <div className={CARTE}>
        <h2 className="text-lg font-bold text-[#0f1f3d]">Destinataire</h2>
        {destinataire ? (
          <p className="mt-2 text-base text-[#0f1f3d]">
            {contact?.name} : <strong>{destinataire}</strong>
          </p>
        ) : (
          <form action={enregistrerEmailClient} className="mt-3 space-y-3">
            <p className="text-base text-slate-600">
              Nous n&apos;avons pas encore l&apos;adresse email de{" "}
              {contact?.name ?? "ce client"}.
            </p>
            <input type="hidden" name="facture" value={ligne.id} />
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-[#0f1f3d]"
            >
              Son adresse email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="off"
              placeholder="compta@dupont.fr"
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-[#0f1f3d] placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
            {messageErreur && (
              <p role="alert" className="text-sm text-red-700">
                {messageErreur}
              </p>
            )}
            <button
              type="submit"
              className="h-12 w-full rounded-xl bg-emerald-600 text-base font-semibold text-white hover:bg-emerald-700"
            >
              Enregistrer l&apos;adresse
            </button>
          </form>
        )}
      </div>

      <div className={CARTE}>
        <h2 className="text-lg font-bold text-[#0f1f3d]">Message</h2>
        <p className="mt-3 text-sm text-slate-500">Objet</p>
        <p className="text-base font-semibold text-[#0f1f3d]">{email.subject}</p>
        <div className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-base text-[#0f1f3d]">
          {email.text}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-base text-slate-700">
          Aucun email n&apos;a été envoyé. L&apos;envoi réel n&apos;est pas encore
          activé : il demande de configurer un service d&apos;envoi, ce que nous
          ferons à la prochaine partie.
        </p>
      </div>

      <Link href="/factures" className={BOUTON_SECONDAIRE}>
        Annuler
      </Link>
    </div>
  );
}

export default function PageRelance({
  searchParams,
}: {
  searchParams: Params;
}) {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <Suspense
          fallback={
            <p className="text-center text-base text-slate-600">Chargement...</p>
          }
        >
          <Contenu searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}