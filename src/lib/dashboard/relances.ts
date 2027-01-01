import { LIBELLES_PALIERS } from "@/lib/reminders/palier";

export type LigneHistoriqueBrute = {
  id: string;
  step: string;
  status: string;
  scheduledFor: string;
  sentAt: string | null;
  createdAt: string;
  toEmail: string | null;
  subject: string | null;
  isTest: boolean;
  errorMessage: string | null;
  factureId: string | null;
  numero: string | null;
  montantCents: number | null;
  contactNom: string | null;
};

export type ElementHistorique = {
  id: string;
  palier: string;
  /** Un horodatage ISO, ou une date AAAA-MM-JJ pour une relance à valider. */
  quand: string;
  nom: string;
  numero: string;
  montantCents: number | null;
  destinataire: string | null;
  objet: string | null;
  test: boolean;
  erreur: string | null;
  factureId: string | null;
};

export type HistoriqueRelances = {
  aValider: ElementHistorique[];
  enCours: ElementHistorique[];
  aVerifier: ElementHistorique[];
  envoyees: ElementHistorique[];
  echecs: ElementHistorique[];
  annulees: ElementHistorique[];
  total: number;
};

function libellePalier(step: string): string {
  return (LIBELLES_PALIERS as Record<string, string>)[step] ?? "Reprise à 45 jours";
}

const date = (iso: string) => Date.parse(iso) || 0;

export function construireHistorique(lignes: LigneHistoriqueBrute[]): HistoriqueRelances {
  const vers = (l: LigneHistoriqueBrute, quand: string): ElementHistorique => ({
    id: l.id,
    palier: libellePalier(l.step),
    quand,
    nom: l.contactNom ?? "Contact inconnu",
    numero: l.numero ?? "—",
    montantCents: l.montantCents,
    destinataire: l.toEmail,
    objet: l.subject,
    test: l.isTest,
    erreur: l.errorMessage,
    factureId: l.factureId,
  });

  const aValider = lignes
    .filter((l) => l.status === "a_valider")
    .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor) || date(a.createdAt) - date(b.createdAt))
    .map((l) => vers(l, l.scheduledFor));
  const enCours = lignes
    .filter((l) => l.status === "envoi_en_cours")
    .sort((a, b) => date(b.createdAt) - date(a.createdAt))
    .map((l) => vers(l, l.createdAt));
  const aVerifier = lignes
    .filter((l) => l.status === "a_verifier")
    .sort((a, b) => date(b.createdAt) - date(a.createdAt))
    .map((l) => vers(l, l.createdAt));
  const envoyees = lignes
    .filter((l) => l.status === "envoyee")
    .sort((a, b) => date(b.sentAt ?? b.createdAt) - date(a.sentAt ?? a.createdAt))
    .map((l) => vers(l, l.sentAt ?? l.createdAt));
  const echecs = lignes
    .filter((l) => l.status === "echec")
    .sort((a, b) => date(b.createdAt) - date(a.createdAt))
    .map((l) => vers(l, l.createdAt));
  const annulees = lignes
    .filter((l) => l.status === "annulee")
    .sort((a, b) => date(b.createdAt) - date(a.createdAt))
    .map((l) => vers(l, l.createdAt));

  return {
    aValider,
    enCours,
    aVerifier,
    envoyees,
    echecs,
    annulees,
    total:
      aValider.length +
      enCours.length +
      aVerifier.length +
      envoyees.length +
      echecs.length +
      annulees.length,
  };
}