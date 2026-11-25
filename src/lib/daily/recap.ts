import { formatCents } from "@/lib/money";
import { formatDateFr } from "@/lib/invoices/affichage";
import { libelleRetard } from "@/lib/invoices/dates";
import { libelleFacturesImpayees } from "@/lib/dashboard/libelles";
import { echapperHtml, nettoyerValeur } from "@/lib/reminders/modeles";
import { LIBELLES_PALIERS } from "@/lib/reminders/palier";
import type { ElementARelancer, ElementReprise } from "@/lib/reminders/liste";

/**
 * Récapitulatif du matin, envoyé à l'entreprise elle-même.
 * Il n'existe QUE s'il y a du nouveau : sinon la fonction renvoie null
 * et rien n'est envoyé. Tous les chiffres viennent des données réelles.
 */

export type ElementFournisseur = {
  nom: string;
  numero: string;
  montantCents: number;
  dueDate: string; // AAAA-MM-JJ
  quand: "dans_3_jours" | "aujourd_hui";
};

export type ElementAVerifier = {
  reminderId: string;
  nom: string;
  numero: string;
  montantCents: number;
  libelle: string;
};

export type DonneesRecap = {
  entreprise: string;
  date: string; // AAAA-MM-JJ
  lien: string; // adresse de l'application
  retardCount: number; // factures à encaisser en retard (toutes)
  retardTotalCents: number;
  nouvellesRelances: ElementARelancer[]; // préparées aujourd'hui
  autresEnAttente: number; // relances déjà en attente de validation
  reprises: ElementReprise[]; // nouvelles reprises manuelles
  fournisseurs: ElementFournisseur[];
  aVerifier: ElementAVerifier[]; // envois interrompus, à contrôler manuellement
};

export type Recap = { subject: string; text: string; html: string };

const LIEN_SUR = /^https?:\/\/\S+$/;
const PROMESSE =
  "Aucun message n’est envoyé à vos clients sans votre confirmation.";

type Bloc = { titre: string; lignes: string[] };

export function nombreActions(d: DonneesRecap): number {
  return (
    d.nouvellesRelances.length +
    d.reprises.length +
    d.fournisseurs.length +
    d.aVerifier.length
  );
}

export function recapNecessaire(d: DonneesRecap): boolean {
  return nombreActions(d) > 0;
}

export function construireRecap(d: DonneesRecap): Recap | null {
  const nombre = nombreActions(d);
  if (nombre === 0) return null;

  if (!LIEN_SUR.test(d.lien)) {
    throw new Error("Le lien de l'application est invalide.");
  }

  const propre = nettoyerValeur;
  const entreprise = propre(d.entreprise);
  const blocs: Bloc[] = [];

  if (d.nouvellesRelances.length > 0) {
    blocs.push({
      titre: `À relancer (${d.nouvellesRelances.length})`,
      lignes: d.nouvellesRelances.map(
        (r) =>
          `${propre(r.nom)} · Facture ${propre(r.numero)} · ${formatCents(r.montantCents)} · ${r.libelle} (${LIBELLES_PALIERS[r.step]})`
      ),
    });
  }

  if (d.reprises.length > 0) {
    blocs.push({
      titre: `À reprendre vous-même (${d.reprises.length})`,
      lignes: d.reprises.map(
        (r) =>
          `${propre(r.nom)} · Facture ${propre(r.numero)} · ${formatCents(r.montantCents)} · ${libelleRetard(r.joursDeRetard)}`
      ),
    });
  }

  if (d.fournisseurs.length > 0) {
    blocs.push({
      titre: `À payer à vos fournisseurs (${d.fournisseurs.length})`,
      lignes: d.fournisseurs.map(
        (f) =>
          `${propre(f.nom)} · Facture ${propre(f.numero)} · ${formatCents(f.montantCents)} · ${
            f.quand === "aujourd_hui" ? "échéance aujourd’hui" : "échéance dans 3 jours"
          } (${formatDateFr(f.dueDate)})`
      ),
    });
  }

  if (d.aVerifier.length > 0) {
    blocs.push({
      titre: `À vérifier manuellement (${d.aVerifier.length})`,
      lignes: d.aVerifier.map(
        (r) =>
          `${propre(r.nom)} · Facture ${propre(r.numero)} · ${formatCents(r.montantCents)} · ${propre(r.libelle)}`
      ),
    });
  }

  const pieds: string[] = [];
  if (d.retardCount > 0) {
    pieds.push(
      `En ce moment : ${libelleFacturesImpayees(d.retardCount)} en retard, pour ${formatCents(d.retardTotalCents)} à encaisser.`
    );
  }
  if (d.autresEnAttente > 0) {
    pieds.push(
      d.autresEnAttente === 1
        ? "1 autre relance attend déjà votre validation."
        : `${d.autresEnAttente} autres relances attendent déjà votre validation.`
    );
  }

  const subject = `Relances du ${formatDateFr(d.date)} : ${nombre} action${nombre > 1 ? "s" : ""} à faire`;
  const intro = `Voici ce qui demande votre attention aujourd’hui (${formatDateFr(d.date)}) pour ${entreprise}.`;

  // Version texte
  const texte: string[] = ["Bonjour,", "", intro, ""];
  for (const bloc of blocs) {
    texte.push(bloc.titre.toUpperCase());
    for (const ligne of bloc.lignes) texte.push(`- ${ligne}`);
    texte.push("");
  }
  for (const pied of pieds) texte.push(pied, "");
  texte.push(`Ouvrir l’application : ${d.lien}`, "", PROMESSE);

  // Version HTML : tout ce qui vient des données est échappé.
  const p = (contenu: string) =>
    `<p style="margin:0 0 16px 0;">${echapperHtml(contenu)}</p>`;
  const html = [
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#0f1f3d;">`,
    p("Bonjour,"),
    p(intro),
    ...blocs.map(
      (bloc) =>
        `<h3 style="margin:16px 0 8px 0;font-size:16px;">${echapperHtml(bloc.titre)}</h3>\n<ul style="margin:0 0 16px 0;padding-left:20px;">${bloc.lignes
          .map((ligne) => `<li style="margin:0 0 8px 0;">${echapperHtml(ligne)}</li>`)
          .join("")}</ul>`
    ),
    ...pieds.map(p),
    `<p style="margin:0 0 16px 0;"><a href="${echapperHtml(d.lien)}" style="display:inline-block;padding:12px 20px;background:#059669;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">Ouvrir l’application</a></p>`,
    `<p style="margin:0;font-size:14px;color:#475569;">${echapperHtml(PROMESSE)}</p>`,
    `</div>`,
  ].join("\n");

  return { subject, text: texte.join("\n"), html };
}