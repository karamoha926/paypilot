import type { InvoiceTiming } from "@/lib/invoices/dates";
import { palierAutomatique } from "./planning";

/**
 * Quand une facture est remise à payer, décide quelle relance annulée
 * doit redevenir "à valider" : celle qui correspond à la situation
 * d'aujourd'hui, et seulement elle. Les relances envoyées ne sont jamais touchées.
 * Renvoie l'identifiant de la relance à restaurer, ou null.
 */
export function relanceARestaurer(
  timing: InvoiceTiming,
  relances: { id: string; step: string; status: string }[]
): string | null {
  const palier = palierAutomatique(timing);
  if (palier === null) return null;

  const step = palier === "arret" ? "j_plus_45" : palier;
  const trouvee = relances.find(
    (r) => r.step === step && r.status === "annulee"
  );
  return trouvee ? trouvee.id : null;
}