import type { Metadata } from "next";
import Link from "next/link";
import { CONSERVATION, EDITEUR, PRESTATAIRES } from "@/lib/legal";
import { NOM_PRODUIT } from "@/lib/marque";
import { PageLegale, Section, Valeur } from "../legal-elements";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function Confidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité">
      <Section titre="Qui est responsable de vos données ?">
        <p>
          <strong>Les données de votre compte</strong> (adresse email, nom de
          votre entreprise, identifiants) : le responsable du traitement est
          l’éditeur de {NOM_PRODUIT}, <Valeur texte={EDITEUR.denomination} />.
          Contact : <Valeur texte={EDITEUR.email} />.
        </p>
        <p>
          <strong>Les données de vos clients et fournisseurs</strong> que vous
          enregistrez (noms, adresses email, factures) : c’est vous qui êtes
          responsable du traitement, puisque vous décidez de les enregistrer
          pour suivre vos factures et envoyer vos relances. {NOM_PRODUIT} les
          traite pour votre compte, selon vos instructions, en tant que
          sous-traitant, et ne les utilise pas pour son propre compte. Les
          engagements correspondants figurent à l’article 7 des{" "}
          <Link href="/conditions" className="font-semibold text-emerald-700 underline">
            conditions d’utilisation
          </Link>
          .
        </p>
      </Section>

      <Section titre="Quelles données sont enregistrées ?">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Votre compte :</strong> adresse email, nom de votre
            entreprise, mot de passe (non conservé en clair).
          </li>
          <li>
            <strong>Vos factures :</strong> numéro, montant, dates d’émission et
            d’échéance, type (à encaisser ou à payer), état de paiement.
          </li>
          <li>
            <strong>Vos clients et fournisseurs :</strong> nom et, si vous la
            renseignez, adresse email.
          </li>
          <li>
            <strong>Vos relances :</strong> type de message, date, destinataire,
            objet, résultat de l’envoi, identifiant technique du message.
          </li>
          <li>
            <strong>Le suivi technique :</strong> dates et résultats des
            vérifications quotidiennes, journaux techniques de l’hébergeur (par
            exemple adresse IP et date de connexion).
          </li>
        </ul>
      </Section>

      <Section titre="Pourquoi, et sur quelle base ?">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Fournir le service</strong> (compte, suivi des factures,
            préparation et envoi des relances, récapitulatif par email) :
            exécution des conditions d’utilisation que vous acceptez.
          </li>
          <li>
            <strong>Assurer la sécurité et prévenir les abus</strong> : intérêt
            légitime de l’éditeur.
          </li>
          <li>
            <strong>Répondre à vos demandes</strong> et respecter les
            obligations légales de l’éditeur.
          </li>
        </ul>
        <p>
          Vos données ne sont ni vendues, ni utilisées à des fins publicitaires.
        </p>
      </Section>

      <Section titre="Qui reçoit ces données ?">
        <p>
          Pour faire fonctionner {NOM_PRODUIT}, l’éditeur fait appel aux
          prestataires suivants :
        </p>
        <ul className="space-y-3">
          {PRESTATAIRES.map((p) => (
            <li key={p.cle} className="rounded-xl border border-slate-200 p-4">
              <p className="font-semibold text-[#0f1f3d]">{p.nom}</p>
              <p className="text-sm">{p.role}</p>
              <p className="text-sm">
                Lieu de traitement : <Valeur texte={p.localisation} />
              </p>
            </li>
          ))}
        </ul>
        <p>
          Lorsqu’un prestataire traite des données en dehors de l’Union
          européenne, l’éditeur s’assure que ce transfert est encadré par les
          garanties prévues par le RGPD.
        </p>
      </Section>

      <Section titre="Combien de temps ?">
        <p>
          Vos données sont conservées tant que votre compte est actif. Après la
          clôture de votre compte, elles sont supprimées dans un délai de{" "}
          <Valeur texte={CONSERVATION.apresCloture} />. Les journaux techniques
          de l’hébergeur sont conservés selon les durées propres à chaque
          prestataire.
        </p>
      </Section>

      <Section titre="Vos droits">
        <p>
          Vous pouvez demander l’accès à vos données, leur rectification, leur
          effacement, leur portabilité, la limitation de leur traitement ou
          vous y opposer, en écrivant à <Valeur texte={EDITEUR.email} />.
        </p>
        <p>
          Si vous estimez que vos droits ne sont pas respectés, vous pouvez
          saisir la CNIL (cnil.fr).
        </p>
      </Section>

      <Section titre="Cookies et stockage sur votre appareil">
        <p>
          {NOM_PRODUIT} n’utilise ni cookie publicitaire, ni outil de mesure
          d’audience. Seuls deux éléments sont utilisés :
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>un cookie de session, nécessaire pour rester connecté ;</li>
          <li>
            un petit programme du navigateur qui conserve une seule page «
            hors connexion », sans aucune donnée personnelle.
          </li>
        </ul>
        <p>
          Ils sont strictement nécessaires au fonctionnement du service : c’est
          pourquoi aucun bandeau de consentement n’est affiché.
        </p>
      </Section>

      <Section titre="Sécurité">
        <ul className="list-disc space-y-2 pl-5">
          <li>Les échanges avec le site sont chiffrés (HTTPS).</li>
          <li>
            Les données de chaque entreprise sont isolées par des règles de
            sécurité appliquées directement dans la base de données : une
            entreprise ne peut pas accéder aux données d’une autre.
          </li>
          <li>
            Les clés d’accès techniques restent côté serveur et ne sont jamais
            envoyées dans votre navigateur.
          </li>
        </ul>
      </Section>

      <Section titre="Intelligence artificielle">
        <p>
          {NOM_PRODUIT} n’utilise aucun modèle d’intelligence artificielle pour
          traiter vos données ou rédiger vos messages : les messages sont des
          textes fixes, que vous pouvez personnaliser.
        </p>
      </Section>
    </PageLegale>
  );
}