import { beforeEach, describe, expect, it, vi } from "vitest";
import { fauxAdmin, type Appel, type Regle } from "@/lib/daily/faux-supabase";
import { reconcilerRelancesBloquees } from "./reconciliation";

const MAINTENANT = "2026-11-12T12:00:00.000Z";
const ANCIEN = "2026-11-12T11:00:00.000Z";
const RECENT = "2026-11-12T11:45:00.000Z";
const SOCIETE = "11111111-1111-4111-8111-111111111111";

const { envoyerEmail } = vi.hoisted(() => ({ envoyerEmail: vi.fn() }));
vi.mock("@/lib/email/envoi", () => ({ envoyerEmail }));

function reglePour(lignes: unknown[]): Regle {
  return (appel: Appel) => {
    if (appel.table === "reminders" && appel.methode === "select") {
      return { data: lignes, error: null };
    }
    if (appel.table === "reminders" && appel.methode === "update") {
      return { data: [{ id: appel.filtres["id"]?.[0] }], error: null };
    }
    return { data: [], error: null };
  };
}

describe("reconcilerRelancesBloquees", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("avec provider_message_id : la relance passe envoyee, aucun renvoi", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour([
        {
          id: "r1",
          provider_message_id: "re_abc",
          envoi_started_at: ANCIEN,
        },
      ])
    );

    const resultat = await reconcilerRelancesBloquees(
      admin,
      SOCIETE,
      MAINTENANT
    );

    expect(resultat).toEqual({ rapportees: ["r1"], aVerifier: [] });
    const maj = appels.find((a) => a.methode === "update");
    expect(maj?.valeurs).toMatchObject({ status: "envoyee" });
    expect(maj?.filtres["status"]).toEqual(["envoi_en_cours"]);
    expect(envoyerEmail).not.toHaveBeenCalled();
    expect(appels.some((a) => a.methode === "insert")).toBe(false);
  });

  it("sans provider_message_id et hors TTL : la relance passe a_verifier, aucun renvoi", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour([
        {
          id: "r2",
          provider_message_id: null,
          envoi_started_at: ANCIEN,
        },
      ])
    );

    const resultat = await reconcilerRelancesBloquees(
      admin,
      SOCIETE,
      MAINTENANT
    );

    expect(resultat).toEqual({ rapportees: [], aVerifier: ["r2"] });
    expect(appels.find((a) => a.methode === "update")?.valeurs).toMatchObject({
      status: "a_verifier",
    });
    expect(envoyerEmail).not.toHaveBeenCalled();
    expect(appels.some((a) => a.methode === "insert")).toBe(false);
  });

  it("envoi_started_at NULL (ligne antérieure à la migration) : a_verifier, aucun renvoi", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour([
        {
          id: "r3",
          provider_message_id: null,
          envoi_started_at: null,
        },
      ])
    );

    const resultat = await reconcilerRelancesBloquees(
      admin,
      SOCIETE,
      MAINTENANT
    );

    expect(resultat.aVerifier).toEqual(["r3"]);
    expect(resultat.rapportees).toEqual([]);
    expect(appels.find((a) => a.methode === "update")?.valeurs).toMatchObject({
      status: "a_verifier",
    });
    expect(envoyerEmail).not.toHaveBeenCalled();
    expect(appels.some((a) => a.methode === "insert")).toBe(false);
  });

  it("sous le TTL : la relance n'est pas touchée", async () => {
    const { admin, appels } = fauxAdmin(
      reglePour([
        {
          id: "r4",
          provider_message_id: null,
          envoi_started_at: RECENT,
        },
      ])
    );

    const resultat = await reconcilerRelancesBloquees(
      admin,
      SOCIETE,
      MAINTENANT
    );

    expect(resultat).toEqual({ rapportees: [], aVerifier: [] });
    expect(appels.some((a) => a.methode === "update")).toBe(false);
    expect(envoyerEmail).not.toHaveBeenCalled();
  });

  it("après reprise, un second passage ne renvoie rien non plus", async () => {
    let lignes: unknown[] = [
      {
        id: "r5",
        provider_message_id: "re_xyz",
        envoi_started_at: ANCIEN,
      },
    ];
    const { admin } = fauxAdmin((appel: Appel) => {
      if (appel.table === "reminders" && appel.methode === "select") {
        const retour = { data: lignes, error: null };
        lignes = [];
        return retour;
      }
      if (appel.table === "reminders" && appel.methode === "update") {
        return { data: [{ id: appel.filtres["id"]?.[0] }], error: null };
      }
      return { data: [], error: null };
    });

    const un = await reconcilerRelancesBloquees(admin, SOCIETE, MAINTENANT);
    const deux = await reconcilerRelancesBloquees(admin, SOCIETE, MAINTENANT);

    expect(un.rapportees).toEqual(["r5"]);
    expect(deux).toEqual({ rapportees: [], aVerifier: [] });
    expect(envoyerEmail).not.toHaveBeenCalled();
  });
});
