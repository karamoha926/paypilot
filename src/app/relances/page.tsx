import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CadrePage } from "@/app/tableau-de-bord/cadre-page";
import { BOUTON_SECONDAIRE } from "@/app/tableau-de-bord/composants";
import { chargerHistoriqueRelances, exigerUtilisateur } from "@/app/tableau-de-bord/donnees";
import { formatCents } from "@/lib/money";
import { formatDateFr } from "@/lib/invoices/affichage";
import { formaterQuand } from "@/lib/invoices/historique";
import {
  construireHistorique,
  type ElementHistorique,
} from "@/lib/dashboard/relances";

export const metadata: Metadata = { title: "Relances" };

const MAX_PAR_GROUPE = 20;

function Groupe({
  titre,
  elements,
  vide,
  type,
}: {
  titre: string;
  elements: ElementHistorique[];
  vide: string;
  type: "avalider" | "envoyee" | "autre";
}) {
  return (
    <section className="rounded-2xl bg-surface p-5 shadow-sm">
      <h2 className="text-xl font-bold text-ink">
        {titre} <span className="text-base font-medium text-faint">({elements.length})</span>
      </h2>
      {elements.length === 0 ? (
        <p className="mt-3 text-base text-muted">{vide}</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {elements.slice(0, MAX_PAR_GROUPE).map((e) => (
            <li key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink">
                  {e.nom}{" "}
                  {e.test && (
                    <span className="ml-1 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning">
                      Test
                    </span>
                  )}
                </p>
                <p className="text-sm text-muted">
                  Facture {e.numero}
                  {e.montantCents !== null ? ` · ${formatCents(e.montantCents)}` : ""} · {e.palier}
                </p>
                {e.destinataire && <p className="text-sm text-muted">À : {e.destinataire}</p>}
                {e.objet && <p className="truncate text-sm text-muted">Objet : {e.objet}</p>}
                {e.erreur && <p className="text-sm text-danger">{e.erreur}</p>}
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="text-sm text-muted">
                  {type === "avalider"
                    ? `Prévue le ${formatDateFr(e.quand)}`
                    : formaterQuand({ instant: Date.parse(e.quand), avecHeure: true })}
                </p>
                {type === "avalider" && e.factureId && (
                  <Link
                    href={`/factures/relance?facture=${e.factureId}`}
                    className="mt-1 inline-flex min-h-11 items-center text-base font-semibold text-brand-text underline"
                  >
                    Voir et envoyer
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {elements.length > MAX_PAR_GROUPE && (
        <p className="mt-3 text-sm text-muted">
          … et {elements.length - MAX_PAR_GROUPE} autre{elements.length - MAX_PAR_GROUPE > 1 ? "s" : ""}.
        </p>
      )}
    </section>
  );
}

async function Contenu() {
  await connection();
  await exigerUtilisateur();

  let lignes;
  try {
    lignes = await chargerHistoriqueRelances();
  } catch {
    return (
      <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-base text-danger">
        Impossible de charger les relances. Réessayez dans un instant.
      </p>
    );
  }
  const h = construireHistorique(lignes);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">Relances</h1>
          <p className="mt-1 text-base text-muted">
            Les messages préparés, envoyés ou annulés. Aucun message ne part sans votre confirmation.
          </p>
        </div>
        <Link href="/parametres/relances" className={BOUTON_SECONDAIRE}>
          Modifier mes messages
        </Link>
      </div>

      <Groupe
        titre="À valider"
        type="avalider"
        elements={h.aValider}
        vide="Aucune relance à valider pour le moment."
      />
      {h.enCours.length > 0 && (
        <Groupe titre="Envoi en cours" type="autre" elements={h.enCours} vide="" />
      )}
      {h.aVerifier.length > 0 && (
        <Groupe
          titre="À vérifier"
          type="autre"
          elements={h.aVerifier}
          vide=""
        />
      )}
      <Groupe
        titre="Envoyées"
        type="envoyee"
        elements={h.envoyees}
        vide="Aucune relance envoyée pour le moment."
      />
      {h.echecs.length > 0 && (
        <Groupe titre="Échecs d’envoi" type="autre" elements={h.echecs} vide="" />
      )}
      <Groupe
        titre="Annulées"
        type="autre"
        elements={h.annulees}
        vide="Aucune relance annulée."
      />
    </>
  );
}

export default function Relances() {
  return (
    <CadrePage>
      <Contenu />
    </CadrePage>
  );
}