import type { Metadata } from "next";
import Link from "next/link";
import { EDITEUR, PRESTATAIRES } from "@/lib/legal";
import { NOM_PRODUIT } from "@/lib/marque";
import { PageLegale, Section, Valeur } from "../legal-elements";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegales() {
  const hebergeurs = PRESTATAIRES.filter((p) => p.hebergeur);

  return (
    <PageLegale titre="Mentions légales">
      <Section titre="Éditeur du site">
        <p>Le site et l’application {NOM_PRODUIT} sont édités par :</p>
        <ul className="space-y-1">
          <li>
            <strong>Nom ou dénomination :</strong> <Valeur texte={EDITEUR.denomination} />
          </li>
          <li>
            <strong>Forme juridique :</strong> <Valeur texte={EDITEUR.forme} />
          </li>
          <li>
            <strong>Adresse :</strong> <Valeur texte={EDITEUR.adresse} />
          </li>
          <li>
            <strong>SIRET :</strong> <Valeur texte={EDITEUR.siret} />
          </li>
          {EDITEUR.tva.trim() !== "" && (
            <li>
              <strong>TVA intracommunautaire :</strong> {EDITEUR.tva}
            </li>
          )}
          <li>
            <strong>Email :</strong> <Valeur texte={EDITEUR.email} />
          </li>
          <li>
            <strong>Téléphone :</strong> <Valeur texte={EDITEUR.telephone} />
          </li>
        </ul>
      </Section>

      <Section titre="Directeur de la publication">
        <p>
          <Valeur texte={EDITEUR.directeurPublication} />
        </p>
      </Section>

      <Section titre="Hébergement">
        <p>Le site et ses données sont hébergés par :</p>
        <ul className="space-y-3">
          {hebergeurs.map((h) => (
            <li key={h.cle} className="rounded-xl border border-slate-200 p-4">
              <p className="font-semibold text-[#0f1f3d]">{h.nom}</p>
              <p className="text-sm">{h.role}</p>
              <p className="text-sm">
                Adresse : <Valeur texte={h.adresse} />
              </p>
              <p className="text-sm">
                Téléphone : <Valeur texte={h.telephone} />
              </p>
              <p className="text-sm">
                Lieu de traitement : <Valeur texte={h.localisation} />
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section titre="Propriété intellectuelle">
        <p>
          Le site, son logo, ses textes et son code sont protégés par le droit
          de la propriété intellectuelle. Sauf accord écrit de l’éditeur, toute
          reproduction ou réutilisation est interdite.
        </p>
      </Section>

      <Section titre="Données personnelles">
        <p>
          Le traitement de vos données est détaillé dans la{" "}
          <Link href="/confidentialite" className="font-semibold text-emerald-700 underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </Section>

      <Section titre="Contact">
        <p>
          Pour toute question : <Valeur texte={EDITEUR.email} />
        </p>
      </Section>
    </PageLegale>
  );
}