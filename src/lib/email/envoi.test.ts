import { describe, expect, it, vi } from "vitest";
import {
  envoyerEmail,
  lireConfigEnvoi,
  type ConfigEnvoi,
  type EmailAEnvoyer,
} from "./envoi";

const CLE = "re_cle_secrete_de_test";

const CONFIG_TEST: ConfigEnvoi = {
  apiKey: CLE,
  from: "Relances <onboarding@resend.dev>",
  mode: "test",
  testRecipient: "moi@exemple.fr",
};

const CONFIG_REEL: ConfigEnvoi = {
  ...CONFIG_TEST,
  mode: "reel",
  testRecipient: undefined,
};

const EMAIL: EmailAEnvoyer = {
  to: "compta@dupont.fr",
  subject: "Facture F-001 : un oubli peut-être ?",
  text: "Bonjour Dupont SARL,",
  html: "<p>Bonjour Dupont SARL,</p>",
  replyTo: "patron@entreprise.fr",
  idempotencyKey: "reminder-123",
};

function reponse(statut: number, corps: unknown): Response {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { "Content-Type": "application/json" },
  });
}

function faux(fabrique: () => Response | Promise<Response>) {
  return vi.fn(async (url: string, init: RequestInit) => {
    // Les paramètres restent typés pour inspecter mock.calls dans les tests.
    void url;
    void init;
    return fabrique();
  });
}

describe("lireConfigEnvoi", () => {
  it("est en mode test par défaut", () => {
    const config = lireConfigEnvoi({});
    expect(config.mode).toBe("test");
    expect(config.apiKey).toBeUndefined();
    expect(lireConfigEnvoi({ EMAIL_MODE: "oui" }).mode).toBe("test");
    expect(lireConfigEnvoi({ EMAIL_MODE: "REEL" }).mode).toBe("test");
  });

  it("passe en mode réel seulement avec EMAIL_MODE=reel", () => {
    const config = lireConfigEnvoi({
      EMAIL_MODE: "reel",
      RESEND_API_KEY: " cle ",
      EMAIL_FROM: "f",
      EMAIL_TEST_RECIPIENT: "t",
    });
    expect(config).toEqual({
      apiKey: "cle",
      from: "f",
      mode: "reel",
      testRecipient: "t",
    });
  });
});

describe("envoyerEmail", () => {
  it("refuse d'envoyer si le service n'est pas configuré", async () => {
    const appel = faux(() => reponse(200, { id: "re_abc" }));
    const r = await envoyerEmail(
      EMAIL,
      { ...CONFIG_REEL, apiKey: undefined },
      appel as unknown as typeof fetch
    );
    expect(r.ok).toBe(false);
    expect(appel).not.toHaveBeenCalled();
  });

  it("mode test : redirige vers l'adresse de test et le signale", async () => {
    const appel = faux(() => reponse(200, { id: "re_abc" }));
    const r = await envoyerEmail(EMAIL, CONFIG_TEST, appel as unknown as typeof fetch);

    expect(r.ok).toBe(true);
    const [, init] = appel.mock.calls[0];
    const corps = JSON.parse(String(init.body));
    expect(corps.to).toEqual(["moi@exemple.fr"]);
    expect(corps.subject).toBe("[TEST] Facture F-001 : un oubli peut-être ?");
    expect(corps.text).toContain("compta@dupont.fr");
    if (r.ok) {
      expect(r.destinataire).toBe("moi@exemple.fr");
    }
  });

  it("mode test sans adresse de test : refuse sans rien envoyer", async () => {
    const appel = faux(() => reponse(200, { id: "re_abc" }));
    const r = await envoyerEmail(
      EMAIL,
      { ...CONFIG_TEST, testRecipient: undefined },
      appel as unknown as typeof fetch
    );
    expect(r.ok).toBe(false);
    expect(appel).not.toHaveBeenCalled();
  });

  it("mode réel : envoie au vrai destinataire avec une clé d'idempotence", async () => {
    const appel = faux(() => reponse(200, { id: "re_abc" }));
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);

    expect(r).toEqual({
      ok: true,
      id: "re_abc",
      destinataire: "compta@dupont.fr",
      sujet: "Facture F-001 : un oubli peut-être ?",
    });
    const [url, init] = appel.mock.calls[0];
    const entetes = init.headers as Record<string, string>;
    const corps = JSON.parse(String(init.body));
    expect(url).toBe("https://api.resend.com/emails");
    expect(entetes["Idempotency-Key"]).toBe("reminder-123");
    expect(entetes.Authorization).toBe(`Bearer ${CLE}`);
    expect(corps.to).toEqual(["compta@dupont.fr"]);
    expect(corps.reply_to).toBe("patron@entreprise.fr");
    expect(corps.subject).not.toContain("[TEST]");
  });

  it("refuse une adresse invalide sans appeler le service", async () => {
    const appel = faux(() => reponse(200, { id: "re_abc" }));
    const r = await envoyerEmail(
      { ...EMAIL, to: "pas-un-email" },
      CONFIG_REEL,
      appel as unknown as typeof fetch
    );
    expect(r.ok).toBe(false);
    expect(appel).not.toHaveBeenCalled();
  });

  it("explique un refus du service", async () => {
    const appel = faux(() =>
      reponse(403, {
        name: "validation_error",
        message: "You can only send testing emails to your own address",
      })
    );
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.message).toContain("refusé ce message");
    }
  });

  it("explique la limite d'envoi atteinte", async () => {
    const appel = faux(() => reponse(429, { name: "rate_limit_exceeded" }));
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.message).toMatch(/limite d'envoi/i);
    }
  });

  it("explique une indisponibilité du service", async () => {
    const appel = faux(() => reponse(500, { name: "internal_server_error" }));
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.message).toMatch(/momentanément indisponible/i);
    }
  });

  it("n'accepte pas une réponse sans identifiant comme un envoi réussi", async () => {
    const appel = faux(() => reponse(200, {}));
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);
    expect(r.ok).toBe(false);
  });

  it("gère une panne réseau sans jamais révéler la clé", async () => {
    const appel = faux(() => {
      throw new Error(`fetch failed, clé ${CLE}`);
    });
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);
    expect(r.ok).toBe(false);
    expect(JSON.stringify(r)).not.toContain(CLE);
  });

  it("signale un délai dépassé comme un résultat incertain", async () => {
    const appel = faux(() => {
      throw Object.assign(new Error("aborted"), { name: "AbortError" });
    });
    const r = await envoyerEmail(EMAIL, CONFIG_REEL, appel as unknown as typeof fetch);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.message).toMatch(/peut-être/);
    }
  });
});