import { libelleRetard, type InvoiceTiming } from "./dates";

/** "2026-11-01" devient "01/11/2026". */
export function formatDateFr(iso: string): string {
  const [annee, mois, jour] = iso.split("-");
  return `${jour}/${mois}/${annee}`;
}

/** Texte court affiché sur chaque facture. */
export function libelleEcheance(timing: InvoiceTiming): string {
  switch (timing.state) {
    case "payee":
      return "Payée";
    case "en_retard":
      return libelleRetard(timing.daysLate);
    case "a_venir":
      if (timing.daysUntilDue === 0) return "Aujourd'hui";
      if (timing.daysUntilDue === 1) return "Demain";
      return `Dans ${timing.daysUntilDue} jours`;
  }
}