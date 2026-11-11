import { echapperHtml } from "@/lib/reminders/modeles";

/**
 * Envoi d'emails via Resend (API HTTP, sans dépendance supplémentaire).
 * C'est le SEUL fichier qui connaît le service d'envoi : pour changer de
 * fournisseur, c'est ici et nulle part ailleurs qu'on modifie.
 *
 * Sécurité : en mode "test" (par défaut), tous les messages sont redirigés
 * vers une seule adresse de test. Aucun vrai client ne peut être contacté.
 */

export type ConfigEnvoi = {
  apiKey: string | undefined;
  from: string | undefined;
  mode: "test" | "reel";
  testRecipient: string | undefined;
};

export type EmailAEnvoyer = {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string | null;
  /** Clé qui empêche un doublon si la même demande est rejouée. */
  idempotencyKey: string;
};

export type ResultatEnvoi =
  | { ok: true; id: string; destinataire: string; sujet: string }
  | { ok: false; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DELAI_MS = 15_000;

/** Lit la configuration. Le mode test est le mode par défaut. */
export function lireConfigEnvoi(
  env: Record<string, string | undefined> = process.env
): ConfigEnvoi {
  const lire = (nom: string) => {
    const valeur = env[nom]?.trim();
    return valeur ? valeur : undefined;
  };
  return {
    apiKey: lire("RESEND_API_KEY"),
    from: lire("EMAIL_FROM"),
    mode: lire("EMAIL_MODE") === "reel" ? "reel" : "test",
    testRecipient: lire("EMAIL_TEST_RECIPIENT"),
  };
}

function lireChamp(donnees: unknown, nom: string): string | undefined {
  if (typeof donnees === "object" && donnees !== null && nom in donnees) {
    const valeur = (donnees as Record<string, unknown>)[nom];
    return typeof valeur === "string" ? valeur : undefined;
  }
  return undefined;
}

function messagePourStatut(statut: number, detail: string | undefined): string {
  if (statut === 429) return "Limite d'envoi atteinte. Réessayez plus tard.";
  if (statut >= 500) {
    return "Le service d'envoi est momentanément indisponible. Réessayez dans un instant.";
  }
  if (statut === 401) {
    return "Le service d'envoi a refusé la clé d'accès. Vérifiez RESEND_API_KEY.";
  }
  if (statut === 400 || statut === 403 || statut === 422) {
    const precision = detail ? ` (${detail.slice(0, 200)})` : "";
    return `Le service d'envoi a refusé ce message${precision}.`;
  }
  return "L'envoi a échoué. Réessayez dans un instant.";
}

/**
 * Envoie un email. Ne renvoie ok: true QUE si le service a confirmé
 * l'envoi en renvoyant un identifiant.
 */
export async function envoyerEmail(
  email: EmailAEnvoyer,
  config: ConfigEnvoi = lireConfigEnvoi(),
  appelFetch: typeof fetch = fetch
): Promise<ResultatEnvoi> {
  if (!config.apiKey || !config.from) {
    return {
      ok: false,
      message: "Le service d'envoi d'emails n'est pas configuré.",
    };
  }

  if (!EMAIL.test(email.to)) {
    return {
      ok: false,
      message: "L'adresse email du destinataire n'est pas valide.",
    };
  }

  let destinataire = email.to;
  let sujet = email.subject;
  let text = email.text;
  let html = email.html;

  if (config.mode === "test") {
    if (!config.testRecipient || !EMAIL.test(config.testRecipient)) {
      return {
        ok: false,
        message:
          "Mode test : l'adresse de test (EMAIL_TEST_RECIPIENT) est absente ou invalide. Aucun email n'a été envoyé.",
      };
    }
    destinataire = config.testRecipient;
    sujet = `[TEST] ${email.subject}`;
    const bandeau = `[TEST] Ce message aurait été envoyé à : ${email.to}`;
    text = `${bandeau}\n\n${email.text}`;
    html = `<p style="margin:0 0 16px 0;padding:8px;background:#fff3cd;">${echapperHtml(bandeau)}</p>\n${email.html}`;
  }

  const controle = new AbortController();
  const minuterie = setTimeout(() => controle.abort(), DELAI_MS);

  try {
    const reponse = await appelFetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": email.idempotencyKey,
      },
      body: JSON.stringify({
        from: config.from,
        to: [destinataire],
        subject: sujet,
        text,
        html,
        ...(email.replyTo ? { reply_to: email.replyTo } : {}),
      }),
      signal: controle.signal,
    });

    const donnees: unknown = await reponse.json().catch(() => null);

    if (reponse.ok) {
      const id = lireChamp(donnees, "id");
      if (id) {
        return { ok: true, id, destinataire, sujet };
      }
      console.error("Réponse du service d'envoi sans identifiant.");
      return {
        ok: false,
        message:
          "Le service d'envoi n'a pas confirmé l'envoi. La relance n'est pas considérée comme envoyée.",
      };
    }

    // On ne journalise que le code et le type d'erreur, jamais de données de facture.
    console.error(
      "Erreur du service d'envoi :",
      reponse.status,
      lireChamp(donnees, "name") ?? ""
    );
    return {
      ok: false,
      message: messagePourStatut(reponse.status, lireChamp(donnees, "message")),
    };
  } catch (erreur) {
    if (erreur instanceof Error && erreur.name === "AbortError") {
      return {
        ok: false,
        message:
          "Le service d'envoi n'a pas répondu à temps. Le message a peut-être été envoyé : vérifiez avant de réessayer.",
      };
    }
    console.error("Impossible de joindre le service d'envoi.");
    return {
      ok: false,
      message:
        "Impossible de joindre le service d'envoi. Réessayez dans un instant.",
    };
  } finally {
    clearTimeout(minuterie);
  }
}