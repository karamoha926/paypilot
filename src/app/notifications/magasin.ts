import { createClient } from "@/lib/supabase/client";
import {
  rendreNotification,
  type NotificationLigne,
  type NotificationRendue,
} from "@/lib/notifications/rendu";

/**
 * L'état des notifications, partagé par la cloche, la barre latérale et la page.
 * Il se met à jour tout seul : temps réel Supabase, puis une vérification chaque minute
 * et à chaque retour sur l'onglet, au cas où la liaison temps réel serait coupée.
 */

export type EtatNotifications = {
  elements: NotificationRendue[];
  nonLues: number;
  pret: boolean;
  erreur: boolean;
};

const INITIAL: EtatNotifications = { elements: [], nonLues: 0, pret: false, erreur: false };

let etat: EtatNotifications = INITIAL;
const ecouteurs = new Set<() => void>();
const surNouvelle = new Set<(n: NotificationRendue) => void>();
let client: ReturnType<typeof createClient> | null = null;
let demarre = false;
let premierChargement = true;
let connus = new Set<string>();

function changer(suivant: EtatNotifications) {
  etat = suivant;
  ecouteurs.forEach((rappel) => rappel());
}

export function lireEtat(): EtatNotifications {
  return etat;
}
export function lireEtatServeur(): EtatNotifications {
  return INITIAL;
}
export function abonner(rappel: () => void): () => void {
  ecouteurs.add(rappel);
  return () => {
    ecouteurs.delete(rappel);
  };
}
/** Appelé pour chaque notification non lue qui arrive après le premier chargement. */
export function ecouterNouvelles(rappel: (n: NotificationRendue) => void): () => void {
  surNouvelle.add(rappel);
  return () => {
    surNouvelle.delete(rappel);
  };
}

async function recharger() {
  if (!client) return;
  const [liste, compte] = await Promise.all([
    client
      .from("notifications")
      .select("id, kind, data, created_at, read_at")
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null),
  ]);
  if (liste.error || compte.error) {
    changer({ ...etat, pret: true, erreur: true });
    return;
  }

  const rendus = ((liste.data ?? []) as NotificationLigne[]).map(rendreNotification);
  if (!premierChargement) {
    for (const n of rendus) {
      if (!n.lue && !connus.has(n.id)) surNouvelle.forEach((rappel) => rappel(n));
    }
  }
  premierChargement = false;
  connus = new Set(rendus.map((n) => n.id));
  changer({ elements: rendus, nonLues: compte.count ?? 0, pret: true, erreur: false });
}

/** Démarre le suivi (une seule fois, même si plusieurs composants l'appellent). */
export function demarrer() {
  if (demarre || typeof window === "undefined") return;
  demarre = true;
  client = createClient();
  void recharger();

  client
    .channel("notifications-entreprise")
    .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => {
      void recharger();
    })
    .subscribe();

  window.setInterval(() => void recharger(), 60_000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void recharger();
  });
}

export async function marquerLue(id: string) {
  if (!client) return;
  const cible = etat.elements.find((n) => n.id === id);
  if (!cible || cible.lue) return;
  changer({
    ...etat,
    elements: etat.elements.map((n) => (n.id === id ? { ...n, lue: true } : n)),
    nonLues: Math.max(0, etat.nonLues - 1),
  });
  const { error } = await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  if (error) void recharger();
}

export async function toutMarquerLu() {
  if (!client || etat.nonLues === 0) return;
  changer({
    ...etat,
    elements: etat.elements.map((n) => ({ ...n, lue: true })),
    nonLues: 0,
  });
  const { error } = await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null);
  if (error) void recharger();
}