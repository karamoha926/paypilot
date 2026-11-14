import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";

const racine = process.cwd();

describe("manifeste de l'application", () => {
  it("respecte les critères d'installation", () => {
    const m = manifest();
    expect(m.name).toBeTruthy();
    expect(m.short_name).toBeTruthy();
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);

    const icones = m.icons ?? [];
    expect(icones.some((i) => i.sizes === "192x192" && i.type === "image/png")).toBe(true);
    expect(icones.some((i) => i.sizes === "512x512" && i.type === "image/png")).toBe(true);
    expect(icones.some((i) => i.purpose === "maskable")).toBe(true);
  });

  it("référence des fichiers d'icônes qui existent", () => {
    for (const icone of manifest().icons ?? []) {
      expect(existsSync(join(racine, "public", icone.src))).toBe(true);
    }
    expect(existsSync(join(racine, "src", "app", "apple-icon.png"))).toBe(true);
  });
});

describe("service worker", () => {
  it("ne met jamais en cache de pages privées : seulement la page hors connexion", () => {
    const sw = readFileSync(join(racine, "public", "sw.js"), "utf8");
    expect(sw).not.toMatch(/\.put\(|addAll\(/);
    expect(sw).toContain("hors-ligne.html");
    expect(existsSync(join(racine, "public", "hors-ligne.html"))).toBe(true);
  });
});