/**
 * Contenu de la page d'accueil publique : textes, offre, FAQ, démonstration.
 * Tout ce qui est écrit ici doit rester VRAI : n'y ajouter ni chiffre inventé, ni témoignage,
 * ni garantie que le produit ne tient pas aujourd'hui. Un test surveille certains mots.
 */
import type { PalierClient } from "@/lib/reminders/modeles";

export const ID = {
  haut: "haut",
  fonctionnalites: "fonctionnalites",
  demonstration: "demonstration",
  fonctionnement: "fonctionnement",
  tarifs: "tarifs",
  faq: "faq",
  contact: "contact",
} as const;

export const NAV_LIENS = [
  { libelle: "Accueil", href: `#${ID.haut}` },
  { libelle: "Fonctionnalités", href: `#${ID.fonctionnalites}` },
  { libelle: "Tarifs", href: `#${ID.tarifs}` },
  { libelle: "FAQ", href: `#${ID.faq}` },
] as const;

export type AccesEssai = "inscription" | "invitation";

/**
 * "inscription" : le bouton mène à la création de compte
 *                 (les inscriptions doivent être ouvertes dans Supabase).
 * "invitation"  : le bouton propose d'écrire pour demander un accès.
 */
export const ACCES_ESSAI: AccesEssai = "inscription";

/** Tarif envisagé après l'essai : à confirmer. "precision" peut valoir "HT" ou "TTC". */
export const PRIX_PREVU = { montant: "24,99 €", periode: "par mois", precision: "" };

export type Cta = { libelle: string; libelleCourt: string; href: string };

export function ctaPrincipal(acces: AccesEssai, email: string): Cta {
  if (acces === "inscription") {
    return {
      libelle: "Commencer gratuitement",
      libelleCourt: "Essayer",
      href: "/inscription",
    };
  }
  const adresse = email.trim();
  if (adresse === "") {
    return {
      libelle: "Accès sur invitation",
      libelleCourt: "Accès",
      href: `#${ID.tarifs}`,
    };
  }
  return {
    libelle: "Demander un accès gratuit",
    libelleCourt: "Demander l’accès",
    href: `mailto:${adresse}?subject=${encodeURIComponent("Demande d’accès à l’essai Paypilot")}`,
  };
}

export const HERO = {
  badge: "Relance de factures pour TPE et PME",
  titreDebut: "Ne perdez plus de temps à courir après ",
  titreAccent: "vos paiements.",
  sousTitre:
    "Paypilot surveille vos factures, détecte les retards de paiement et prépare automatiquement vos relances. Vous gardez le contrôle sur chaque envoi.",
  pastilles: [
    "Vous validez chaque message avant l’envoi",
    "Aucune intelligence artificielle : des textes clairs que vous maîtrisez",
    "Installable sur votre téléphone",
  ],
} as const;

export const TITRE_COMPLET = `${HERO.titreDebut}${HERO.titreAccent}`;

export type IconeNom =
  | "suivi"
  | "retard"
  | "relance"
  | "controle"
  | "reglage"
  | "import"
  | "historique"
  | "mobile"
  | "recap";

export const FONCTIONNALITES: readonly {
  icone: IconeNom;
  titre: string;
  texte: string;
}[] = [
  {
    icone: "suivi",
    titre: "Un suivi clair de vos factures",
    texte:
      "Les factures à encaisser et celles à payer à vos fournisseurs sont séparées. Vous voyez d’un coup d’œil ce qu’on vous doit et ce que vous devez.",
  },
  {
    icone: "retard",
    titre: "Les retards repérés pour vous",
    texte:
      "Chaque jour, Paypilot compare vos échéances à la date du jour, en heure de Paris, et signale les factures en retard avec le nombre de jours.",
  },
  {
    icone: "relance",
    titre: "Des relances prêtes chaque matin",
    texte:
      "Un rappel avant l’échéance, puis des messages de plus en plus fermes à 3, 15 et 30 jours de retard. Au-delà de 45 jours, vous reprenez la main.",
  },
  {
    icone: "controle",
    titre: "Vous validez chaque envoi",
    texte:
      "Aperçu du message, confirmation, historique : rien ne part sans votre accord.",
  },
  {
    icone: "reglage",
    titre: "Des messages à votre image",
    texte:
      "Modifiez le texte de chaque message et activez ou désactivez chaque étape de relance.",
  },
  {
    icone: "import",
    titre: "Import depuis Excel",
    texte:
      "Importez vos factures depuis un fichier CSV, avec un contrôle ligne par ligne avant l’enregistrement.",
  },
  {
    icone: "historique",
    titre: "L’historique de chaque facture",
    texte:
      "Date d’ajout, messages préparés, envoyés ou annulés, paiement : tout est retracé au même endroit.",
  },
  {
    icone: "recap",
    titre: "Un récapitulatif seulement si besoin",
    texte:
      "Paypilot vous écrit quand il y a du nouveau à traiter, et reste silencieux le reste du temps.",
  },
  {
    icone: "mobile",
    titre: "Sur votre téléphone",
    texte:
      "Installez Paypilot sur votre écran d’accueil et suivez vos factures de n’importe où.",
  },
];

export const ETAPES = [
  {
    numero: 1,
    titre: "Ajoutez vos factures",
    texte:
      "Saisissez-les en quelques clics ou importez un fichier CSV. Paypilot distingue ce qu’on vous doit de ce que vous devez.",
  },
  {
    numero: 2,
    titre: "Paypilot prépare vos relances",
    texte:
      "Chaque matin, il repère les retards et prépare le bon message pour chaque facture concernée.",
  },
  {
    numero: 3,
    titre: "Vous relisez et vous envoyez",
    texte:
      "Vous contrôlez l’aperçu, vous confirmez, et l’envoi est enregistré dans l’historique.",
  },
] as const;

export type Plan = {
  id: string;
  nom: string;
  prix: string;
  periode: string;
  mention: string;
  points: readonly string[];
  disponible: boolean;
};

const PRECISION = PRIX_PREVU.precision ? ` ${PRIX_PREVU.precision}` : "";
const PRIX_TEXTE = `${PRIX_PREVU.montant} ${PRIX_PREVU.periode}${PRECISION}`;

export const PLANS: readonly Plan[] = [
  {
    id: "essai",
    nom: "Essai gratuit",
    prix: "0 €",
    periode: "pendant la phase de test",
    mention:
      "Sans carte bancaire, sans engagement. Service fourni en l’état pendant l’essai.",
    points: [
      "Toutes les fonctionnalités de Paypilot",
      "Factures à encaisser et factures fournisseurs",
      "Relances préparées chaque matin, envoyées après votre validation",
      "Messages personnalisables",
      "Import CSV et historique des factures",
      "Export et suppression de vos données à tout moment",
    ],
    disponible: true,
  },
  {
    id: "paypilot",
    nom: "Paypilot",
    prix: PRIX_PREVU.montant,
    periode: `${PRIX_PREVU.periode}${PRECISION}`,
    mention: "Tarif prévu après la phase de test, à confirmer avant le lancement.",
    points: [
      "Tout ce que contient l’essai",
      "14 jours d’essai gratuit",
      "Jusqu’à 150 factures par mois",
      "Hébergement de production avec sauvegardes (prévu)",
    ],
    disponible: false,
  },
];

export const FAQ: readonly { question: string; reponse: string }[] = [
  {
    question: "Paypilot envoie-t-il des messages sans mon accord ?",
    reponse:
      "Non. Chaque message est préparé « à valider » : vous voyez l’aperçu, vous confirmez, et l’envoi est enregistré dans l’historique de la facture.",
  },
  {
    question: "Que fait Paypilot chaque matin ?",
    reponse:
      "Il passe en revue vos factures non payées, repère celles qui sont en retard ou proches de l’échéance et prépare le message qui correspond à chacune. Il vous envoie un récapitulatif par email seulement s’il y a du nouveau.",
  },
  {
    question: "Quand les relances sont-elles préparées ?",
    reponse:
      "Un rappel dans les 3 jours avant l’échéance, puis des messages à partir de 3, 15 et 30 jours de retard. Après 45 jours, les relances automatiques s’arrêtent et la facture vous est signalée : vous la reprenez vous-même.",
  },
  {
    question: "Utilisez-vous l’intelligence artificielle ?",
    reponse:
      "Non. Paypilot n’utilise aucune intelligence artificielle : les messages sont des textes fixes, que vous pouvez personnaliser.",
  },
  {
    question: "Paypilot calcule-t-il les pénalités de retard ?",
    reponse:
      "Non. Paypilot ne calcule ni pénalités ni indemnités, et n’envoie aucune mise en demeure. Les messages proposés sont courtois, et vous restez responsable des relances que vous envoyez.",
  },
  {
    question: "Mes factures sont dans un autre logiciel : est-ce compatible ?",
    reponse:
      "Paypilot ne se connecte pas encore aux logiciels de facturation ou de comptabilité. Vous pouvez saisir vos factures ou les importer depuis un fichier CSV, par exemple exporté d’Excel.",
  },
  {
    question: "Mes données sont-elles protégées ?",
    reponse:
      "Les échanges avec le site sont chiffrés, et les données de chaque entreprise sont isolées par des règles de sécurité appliquées directement dans la base de données. Vous pouvez exporter ou supprimer vos données à tout moment depuis « Mon compte ».",
  },
  {
    question: "Puis-je l’utiliser sur mon téléphone ?",
    reponse:
      "Oui. Paypilot s’installe sur l’écran d’accueil : avec Chrome sur Android, avec Safari sur iPhone.",
  },
  {
    question: "Combien ça coûte ?",
    reponse: `L’essai est gratuit pendant la phase de test, sans carte bancaire. Le tarif prévu ensuite est de ${PRIX_TEXTE}, à confirmer avant le lancement.`,
  },
  {
    question: "Que se passe-t-il quand une facture est payée ?",
    reponse:
      "Vous cliquez sur « Déjà payée » : les messages en attente sont annulés et plus aucun rappel n’est préparé. Si vous vous êtes trompé, vous pouvez la remettre à payer.",
  },
];

/** Données fictives de la démonstration (clairement signalées comme telles sur la page). */
export const DEMO: {
  entreprise: string;
  factures: readonly {
    id: string;
    nom: string;
    numero: string;
    montantCents: number;
    joursDeRetard: number;
    palier: PalierClient;
  }[];
} = {
  entreprise: "Plomberie Martin",
  factures: [
    { id: "d1", nom: "Cabinet Moreau", numero: "F-2026-009", montantCents: 240000, joursDeRetard: 32, palier: "j_plus_30" },
    { id: "d2", nom: "Boulangerie Lefèvre", numero: "F-2026-014", montantCents: 125000, joursDeRetard: 18, palier: "j_plus_15" },
    { id: "d3", nom: "SARL Dubois", numero: "F-2026-021", montantCents: 60000, joursDeRetard: 5, palier: "j_plus_3" },
  ],
};

export const DEMO_TOTAL_CENTS = DEMO.factures.reduce(
  (somme, f) => somme + f.montantCents,
  0
);

/** Tous les textes de promesse de la page, pour les contrôler dans un test. */
export function tousLesTextes(): string[] {
  return [
    HERO.badge,
    TITRE_COMPLET,
    HERO.sousTitre,
    ...HERO.pastilles,
    ...FONCTIONNALITES.flatMap((f) => [f.titre, f.texte]),
    ...ETAPES.flatMap((e) => [e.titre, e.texte]),
    ...PLANS.flatMap((p) => [p.nom, p.mention, ...p.points]),
    ...FAQ.flatMap((f) => [f.question, f.reponse]),
  ];
}