import type { InvoiceTiming } from "@/lib/invoices/dates";
import type { PalierClient } from "./modeles";

export const LIBELLES_PALIERS: Record<PalierClient, string> = {
  j_moins_3: "Rappel avant l'échéance",
  j_plus_3: "Rappel poli (oubli possible)",
  j_plus_15: "Relance ferme",
  j_plus_30: "Dernier rappel",
};

/**
 * Propose le modèle adapté à la situation d'une facture à encaisser.
 * Renvoie null quand aucune relance ne doit être envoyée.
 */
export function palierSuggere(timing: InvoiceTiming): PalierClient | null {
  switch (timing.state) {
    case "payee":
      return null;
    case "a_venir":
      return timing.daysUntilDue <= 3 ? "j_moins_3" : null;
    case "en_retard":
      if (timing.daysLate >= 30) return "j_plus_30";
      if (timing.daysLate >= 15) return "j_plus_15";
      return "j_plus_3";
  }
}