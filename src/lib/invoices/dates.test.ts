import { describe, expect, it } from "vitest";
import {
  daysBetween,
  getInvoiceTiming,
  libelleRetard,
  todayInParis,
} from "./dates";

describe("todayInParis", () => {
  it("utilise l'heure d'hiver (UTC+1)", () => {
    expect(todayInParis(new Date("2026-11-01T12:00:00Z"))).toBe("2026-11-01");
    // 23 h 30 UTC = 0 h 30 le lendemain à Paris
    expect(todayInParis(new Date("2026-11-01T23:30:00Z"))).toBe("2026-11-02");
  });

  it("utilise l'heure d'été (UTC+2)", () => {
    // 21 h 30 UTC = 23 h 30 à Paris, même jour
    expect(todayInParis(new Date("2026-07-14T21:30:00Z"))).toBe("2026-07-14");
    // 22 h 30 UTC = 0 h 30 le lendemain à Paris
    expect(todayInParis(new Date("2026-07-14T22:30:00Z"))).toBe("2026-07-15");
  });
});

describe("daysBetween", () => {
  it("compte les jours dans les deux sens", () => {
    expect(daysBetween("2026-11-01", "2026-11-01")).toBe(0);
    expect(daysBetween("2026-11-01", "2026-11-02")).toBe(1);
    expect(daysBetween("2026-11-02", "2026-11-01")).toBe(-1);
  });

  it("n'est pas faussé par le passage à l'heure d'été ou d'hiver", () => {
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
  });

  it("gère les années bissextiles et le changement d'année", () => {
    expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
    expect(daysBetween("2026-02-28", "2026-03-01")).toBe(1);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("refuse les dates invalides", () => {
    expect(() => daysBetween("2026-02-30", "2026-03-01")).toThrow();
    expect(() => daysBetween("n'importe quoi", "2026-03-01")).toThrow();
  });
});

describe("getInvoiceTiming", () => {
  const aujourdhui = "2026-11-01";

  it("à venir : échéance aujourd'hui ou dans le futur", () => {
    expect(
      getInvoiceTiming({ status: "a_payer", dueDate: "2026-11-01" }, aujourdhui)
    ).toEqual({ state: "a_venir", daysUntilDue: 0 });
    expect(
      getInvoiceTiming({ status: "a_payer", dueDate: "2026-11-15" }, aujourdhui)
    ).toEqual({ state: "a_venir", daysUntilDue: 14 });
  });

  it("en retard d'un jour", () => {
    expect(
      getInvoiceTiming({ status: "a_payer", dueDate: "2026-10-31" }, aujourdhui)
    ).toEqual({ state: "en_retard", daysLate: 1 });
  });

  it("en retard depuis plusieurs semaines", () => {
    expect(
      getInvoiceTiming({ status: "a_payer", dueDate: "2026-10-01" }, aujourdhui)
    ).toEqual({ state: "en_retard", daysLate: 31 });
  });

  it("payée : jamais en retard, même avec une échéance très ancienne", () => {
    expect(
      getInvoiceTiming({ status: "payee", dueDate: "2026-01-01" }, aujourdhui)
    ).toEqual({ state: "payee" });
  });
});

describe("libelleRetard", () => {
  it("gère le singulier et le pluriel", () => {
    expect(libelleRetard(1)).toBe("1 jour de retard");
    expect(libelleRetard(3)).toBe("3 jours de retard");
  });
});