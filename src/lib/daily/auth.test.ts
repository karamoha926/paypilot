import { describe, expect, it } from "vitest";
import { verifierSecretCron } from "./auth";

const SECRET = "a".repeat(64);

describe("verifierSecretCron", () => {
  it("accepte le bon secret", () => {
    expect(verifierSecretCron(`Bearer ${SECRET}`, SECRET)).toBe(true);
  });

  it("refuse une requête sans en-tête", () => {
    expect(verifierSecretCron(null, SECRET)).toBe(false);
    expect(verifierSecretCron("", SECRET)).toBe(false);
  });

  it("refuse un mauvais secret", () => {
    expect(verifierSecretCron(`Bearer ${"b".repeat(64)}`, SECRET)).toBe(false);
    expect(verifierSecretCron(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(verifierSecretCron("Bearer court", SECRET)).toBe(false);
  });

  it("refuse un en-tête sans le mot Bearer", () => {
    expect(verifierSecretCron(SECRET, SECRET)).toBe(false);
  });

  it("refuse tout si le secret n'est pas configuré ou trop faible", () => {
    expect(verifierSecretCron("Bearer ", undefined)).toBe(false);
    expect(verifierSecretCron("Bearer court", "court")).toBe(false);
    expect(verifierSecretCron(`Bearer ${SECRET}`, "")).toBe(false);
  });
});