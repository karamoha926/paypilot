"use client";

import { useRef, useState } from "react";

type Props = {
  entreprise: string;
  factures: {
    id: string;
    nom: string;
    numero: string;
    montant: string;
    palier: string;
    retard: string;
  }[];
  destinataire: string;
  objet: string;
  message: string;
};

const ONGLETS = [
  { id: "matin", titre: "1. Le matin" },
  { id: "relecture", titre: "2. Vous relisez" },
  { id: "envoi", titre: "3. Vous confirmez" },
] as const;
type OngletId = (typeof ONGLETS)[number]["id"];

const FAUX_BOUTON_VERT =
  "inline-flex h-11 items-center justify-center rounded-xl bg-brand px-4 text-base font-semibold text-white";
const FAUX_BOUTON_GRIS =
  "inline-flex h-11 items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-base font-semibold text-ink";

export default function Demonstration({
  entreprise,
  factures,
  destinataire,
  objet,
  message,
}: Props) {
  const [actif, setActif] = useState<OngletId>("matin");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function surTouche(e: React.KeyboardEvent, index: number) {
    let suivant = index;
    if (e.key === "ArrowRight") suivant = (index + 1) % ONGLETS.length;
    else if (e.key === "ArrowLeft") suivant = (index - 1 + ONGLETS.length) % ONGLETS.length;
    else if (e.key === "Home") suivant = 0;
    else if (e.key === "End") suivant = ONGLETS.length - 1;
    else return;
    e.preventDefault();
    const cible = ONGLETS[suivant].id;
    setActif(cible);
    refs.current[cible]?.focus();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div role="tablist" aria-label="Démonstration en trois étapes" className="grid grid-cols-3 gap-2">
        {ONGLETS.map((onglet, index) => (
          <button
            key={onglet.id}
            ref={(el) => {
              refs.current[onglet.id] = el;
            }}
            type="button"
            role="tab"
            id={`onglet-${onglet.id}`}
            aria-selected={actif === onglet.id}
            aria-controls={`panneau-${onglet.id}`}
            tabIndex={actif === onglet.id ? 0 : -1}
            onClick={() => setActif(onglet.id)}
            onKeyDown={(e) => surTouche(e, index)}
            className={`min-h-12 rounded-xl px-2 text-sm font-semibold transition-colors sm:text-base ${
              actif === onglet.id
                ? "bg-navy text-white"
                : "bg-surface text-muted ring-1 ring-line hover:bg-canvas"
            }`}
          >
            {onglet.titre}
          </button>
        ))}
      </div>

      <div
        key={actif}
        role="tabpanel"
        id={`panneau-${actif}`}
        aria-labelledby={`onglet-${actif}`}
        className="mt-4 animate-[apparition_0.35s_ease-out_both] rounded-2xl border border-line bg-surface p-5 shadow-lg shadow-slate-900/5 motion-reduce:animate-none sm:p-7"
      >
        {actif === "matin" && (
          <div>
            <p className="text-sm font-semibold text-faint">
              Ce matin, pour {entreprise}
            </p>
            <h3 className="mt-1 text-xl font-bold text-ink">
              À relancer aujourd’hui
            </h3>
            <p className="mt-1 text-sm text-muted">
              Paypilot a repéré les retards et préparé un message pour chaque facture.
              Aucun message ne part sans votre confirmation.
            </p>
            <ul className="mt-4 space-y-3">
              {factures.map((f) => (
                <li key={f.id} className="rounded-xl border border-danger-line bg-danger-soft p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{f.nom}</p>
                      <p className="text-sm text-muted">Facture {f.numero}</p>
                    </div>
                    <p className="shrink-0 font-bold text-ink">{f.montant}</p>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-danger">
                    {f.palier} · {f.retard}
                  </p>
                  <span className={`${FAUX_BOUTON_VERT} mt-3 w-full`}>Voir et envoyer</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {actif === "relecture" && (
          <div>
            <h3 className="text-xl font-bold text-ink">Aperçu de la relance</h3>
            <p className="mt-1 text-sm text-muted">
              Vous lisez exactement le message qui partira, et vous pouvez en modifier le texte.
            </p>
            <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
              <p className="text-sm text-faint">À : {destinataire}</p>
              <p className="mt-1 text-sm text-faint">Objet</p>
              <p className="font-semibold text-ink">{objet}</p>
              <div className="mt-4 whitespace-pre-wrap rounded-xl bg-surface p-4 text-base text-ink ring-1 ring-line">
                {message}
              </div>
            </div>
          </div>
        )}

        {actif === "envoi" && (
          <div>
            <h3 className="text-xl font-bold text-ink">Vous décidez</h3>
            <div className="mt-4 rounded-2xl border border-brand-line bg-brand-soft p-5">
              <p className="text-base font-semibold text-ink">
                Confirmer l’envoi de cette relance ?
              </p>
              <p className="mt-2 text-base text-body">
                Le message sera envoyé à {destinataire}.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <span className={FAUX_BOUTON_GRIS}>Annuler</span>
                <span className={FAUX_BOUTON_VERT}>Oui, envoyer</span>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-brand-line bg-surface p-5">
              <p className="text-lg font-bold text-brand-text">✓ Relance envoyée</p>
              <p className="mt-1 text-base text-body">
                L’envoi est enregistré dans l’historique de la facture, avec la date,
                l’heure et le destinataire.
              </p>
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-center text-sm text-faint">
        Démonstration avec des données fictives : aucun message n’est envoyé.
      </p>
    </div>
  );
}