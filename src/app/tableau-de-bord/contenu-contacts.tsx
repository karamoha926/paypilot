import Link from "next/link";
import { connection } from "next/server";
import { formatCents } from "@/lib/money";
import { libelleRetard, todayInParis } from "@/lib/invoices/dates";
import type { Direction } from "@/lib/invoices/validation";
import { construireContacts, totauxContacts } from "@/lib/dashboard/contacts";
import { pluriel } from "@/lib/dashboard/situation";
import { chargerFactures, exigerUtilisateur } from "./donnees";
import { BOUTON_PRINCIPAL, CarteChiffre } from "./composants";

const TEXTES = {
  a_encaisser: {
    titre: "Clients",
    intro: "Les clients à qui vous avez émis des factures.",
    mot: "client",
    total: "Total à encaisser",
    vide: "Aucun client pour le moment. Ajoutez une facture pour créer votre premier client.",
  },
  a_payer: {
    titre: "Fournisseurs",
    intro: "Les fournisseurs dont vous avez enregistré les factures.",
    mot: "fournisseur",
    total: "Total à payer",
    vide: "Aucun fournisseur pour le moment. Ajoutez une facture à payer pour créer votre premier fournisseur.",
  },
} as const;

export default async function ContenuContacts({ direction }: { direction: Direction }) {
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

  const t = TEXTES[direction];
  const fiches = construireContacts(factures, direction, todayInParis());
  const totaux = totauxContacts(fiches);
  const client = direction === "a_encaisser";

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">{t.titre}</h1>
          <p className="mt-1 text-base text-muted">{t.intro}</p>
        </div>
        <Link href="/factures/nouvelle" className={BOUTON_PRINCIPAL}>
          Ajouter une facture
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <CarteChiffre libelle={client ? "Clients" : "Fournisseurs"}>{totaux.nombre}</CarteChiffre>
        <CarteChiffre libelle={t.total}>{formatCents(totaux.impayeesCents)}</CarteChiffre>
        <CarteChiffre libelle="Dont en retard" ton={totaux.retardCents > 0 ? "danger" : "neutre"}>
          {formatCents(totaux.retardCents)}
        </CarteChiffre>
      </div>

      <section className="rounded-2xl bg-surface p-5 shadow-sm">
        {fiches.length === 0 ? (
          <p className="text-base text-muted">{t.vide}</p>
        ) : (
          <ul className="divide-y divide-line">
            {fiches.map((f) => (
              <li
                key={f.contactId}
                className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-ink">{f.nom}</p>
                  <p className="text-sm text-muted">
                    {f.email ?? (client ? "Pas d’adresse email" : "Adresse email non renseignée")}
                  </p>
                  {client && f.email === null && (
                    <p className="mt-1 inline-flex rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                      Impossible à relancer par email
                    </p>
                  )}
                </div>
                <div className="sm:text-right">
                  <p className="text-base font-bold text-ink">
                    {f.impayeesCount > 0
                      ? `${formatCents(f.impayeesCents)} · ${pluriel(f.impayeesCount, "facture")}`
                      : "Rien en attente"}
                  </p>
                  {f.retardCount > 0 && (
                    <p className="text-sm font-semibold text-danger">
                      {formatCents(f.retardCents)} en retard · {libelleRetard(f.joursRetardMax)}
                    </p>
                  )}
                  {f.payeesCount > 0 && (
                    <p className="text-sm text-muted">
                      {pluriel(f.payeesCount, "facture")} payée{f.payeesCount > 1 ? "s" : ""}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}