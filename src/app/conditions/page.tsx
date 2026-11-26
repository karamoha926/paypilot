import type { Metadata } from "next";
import Link from "next/link";
import { EDITEUR } from "@/lib/legal";
import { NOM_PRODUIT } from "@/lib/marque";
import { PageLegale, Section, Valeur } from "../legal-elements";

export const metadata: Metadata = { title: "Conditions d’utilisation" };

export default function Conditions() {
  return (
    <PageLegale titre="Conditions d’utilisation de la version d’essai">
      <Section titre="Article 1 – Objet et statut de l’essai">
        <p>
          Ces conditions encadrent l’utilisation gratuite de la version d’essai
          de {NOM_PRODUIT} par les entreprises invitées par l’éditeur. L’essai
          est gratuit, sans engagement, réservé à un usage professionnel, et
          peut évoluer ou être interrompu.
        </p>
      </Section>

      <Section titre="Article 2 – Compte et sécurité">
        <p>
          Vous créez un compte avec une adresse email et un mot de passe. Vous
          êtes responsable de la confidentialité de vos identifiants et vous
          prévenez l’éditeur sans délai en cas d’accès non autorisé.
        </p>
      </Section>

      <Section titre="Article 3 – Ce que fait le service, et ce qu’il ne fait pas">
        <p>
          {NOM_PRODUIT} est un outil d’aide au suivi et à la relance de vos
          factures. Il ne fournit aucun conseil juridique, comptable ou fiscal,
          ne calcule ni pénalités de retard ni indemnités de recouvrement, et
          n’envoie aucune mise en demeure. Les messages proposés par défaut sont
          des modèles courtois : relisez-les et adaptez-les à votre situation.
        </p>
      </Section>

      <Section titre="Article 4 – Vos engagements">
        <ul className="list-disc space-y-2 pl-5">
          <li>fournir des informations exactes ;</li>
          <li>
            n’enregistrer que des données que vous avez le droit de traiter ;
          </li>
          <li>
            ne pas tenter d’accéder aux données d’autres utilisateurs ni de
            perturber le service ;
          </li>
          <li>
            respecter les lois applicables, notamment pour la relance de vos
            débiteurs.
          </li>
        </ul>
      </Section>

      <Section titre="Article 5 – Messages envoyés à vos clients">
        <p>
          Aucun message n’est envoyé à vos clients sans votre confirmation.
          Vous êtes l’auteur de ces messages et vous en êtes responsable, y
          compris lorsque vous modifiez les textes proposés. Vous vous engagez
          à n’y inclure aucun contenu illicite, trompeur, injurieux ou
          menaçant, ni aucune menace d’action en justice dont vous ne seriez
          pas certain du bien-fondé.
        </p>
      </Section>

      <Section titre="Article 6 – Disponibilité et absence de garantie pendant l’essai">
        <p>
          Pendant l’essai, le service est fourni en l’état, sans engagement de
          disponibilité ni de sauvegarde. Conservez vos propres copies de vos
          factures.
        </p>
      </Section>

      <Section titre="Article 7 – Données personnelles de vos clients et fournisseurs">
        <p>
          <strong>7.1 Rôles.</strong> Pour les données personnelles de vos
          clients et fournisseurs que vous enregistrez, vous êtes responsable
          du traitement et l’éditeur est votre sous-traitant au sens du RGPD.
        </p>
        <p>
          <strong>7.2 Objet, nature et durée.</strong> Le traitement consiste à
          héberger ces données, à les afficher, à calculer des échéances et des
          retards, à préparer et, sur votre confirmation, à envoyer des
          messages de relance. Il dure aussi longtemps que vous utilisez le
          service.
        </p>
        <p>
          <strong>7.3 Données et personnes concernées.</strong> Noms et
          adresses email (facultatives) de vos clients et fournisseurs, numéros
          et montants de leurs factures.
        </p>
        <p>
          <strong>7.4 Engagements de l’éditeur.</strong> L’éditeur s’engage à :
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            traiter ces données uniquement sur vos instructions, c’est-à-dire
            vos actions dans l’application ;
          </li>
          <li>
            garantir la confidentialité des personnes autorisées à y accéder ;
          </li>
          <li>mettre en œuvre des mesures de sécurité appropriées ;</li>
          <li>
            ne recourir qu’aux prestataires listés dans la{" "}
            <Link href="/confidentialite" className="font-semibold text-emerald-700 underline">
              politique de confidentialité
            </Link>
            , et vous informer de tout changement ;
          </li>
          <li>vous aider à répondre aux demandes d’exercice de droits ;</li>
          <li>
            vous avertir sans délai excessif en cas de violation de données
            personnelles ;
          </li>
          <li>
            supprimer ou vous restituer les données à la fin de l’essai ;
          </li>
          <li>
            vous fournir les informations nécessaires pour démontrer le respect
            de ces obligations.
          </li>
        </ul>
        <p>
          <strong>7.5 Vos engagements.</strong> Vous avez le droit d’enregistrer
          ces données et vous informez vos clients et fournisseurs que leurs
          données sont traitées pour le suivi de vos factures.
        </p>
      </Section>

      <Section titre="Article 8 – Responsabilité">
        <p>
          Dans les limites permises par la loi, l’éditeur n’est pas responsable
          des dommages indirects, par exemple une perte de chiffre d’affaires
          ou un impayé non recouvré. Aucune clause des présentes conditions
          n’exclut une responsabilité que la loi interdit d’exclure.
        </p>
      </Section>

      <Section titre="Article 9 – Fin de l’essai et suppression des données">
        <p>
          L’essai prend fin à la date indiquée par l’éditeur ou à votre demande.
          Vous pouvez demander à tout moment la suppression de votre compte et
          de vos données par email. À la fin de l’essai, vos données sont
          supprimées dans le délai indiqué dans la politique de
          confidentialité, sauf si vous passez à une offre payante.
        </p>
      </Section>

      <Section titre="Article 10 – Retours d’expérience">
        <p>
          Vous pouvez faire part de vos remarques à l’éditeur. Il peut les
          utiliser pour améliorer {NOM_PRODUIT}, sans jamais publier de données
          permettant de vous identifier sans votre accord.
        </p>
      </Section>

      <Section titre="Article 11 – Droit applicable et contact">
        <p>
          Ces conditions sont régies par le droit français. Pour toute question
          : <Valeur texte={EDITEUR.email} />.
        </p>
        <p>
          Voir aussi les{" "}
          <Link href="/mentions-legales" className="font-semibold text-emerald-700 underline">
            mentions légales
          </Link>{" "}
          et la{" "}
          <Link href="/confidentialite" className="font-semibold text-emerald-700 underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </Section>
    </PageLegale>
  );
}