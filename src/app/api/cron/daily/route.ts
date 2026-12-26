import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayInParis } from "@/lib/invoices/dates";
import { verifierSecretCron } from "@/lib/daily/auth";
import { executerTacheQuotidienne } from "@/lib/daily/executer";
import {
  envoyerRecapsDuJour,
  type ResumeRecaps,
} from "@/lib/daily/recap-envoi";

export async function GET(request: Request) {
  if (
    !verifierSecretCron(
      request.headers.get("authorization"),
      process.env.CRON_SECRET
    )
  ) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }

  try {
    const admin = createAdminClient();
    const today = todayInParis();

    const preparation = await executerTacheQuotidienne(admin, today);

    // Notifications d'échéance du jour et nettoyage des anciennes : sans effet sur le reste en cas d'échec.
    try {
      const { error: erreurNotifications } = await admin.rpc("maintenance_notifications", {
        p_jour: today,
      });
      if (erreurNotifications) {
        console.error("Erreur des notifications :", erreurNotifications.code ?? "inconnue");
      }
    } catch {
      console.error("Erreur des notifications : appel impossible.");
    }

    // Le récapitulatif est indépendant de la préparation : s'il échoue,
    // les relances préparées restent valables.
    let recaps: ResumeRecaps | { erreur: string };
    try {
      recaps = await envoyerRecapsDuJour(admin, today);
    } catch (erreur) {
      console.error(
        "Erreur des récapitulatifs :",
        erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
      );
      recaps = { erreur: "Les récapitulatifs ont échoué." };
    }

    return NextResponse.json({ ...preparation, recaps });
  } catch (erreur) {
    console.error(
      "Erreur de la tâche quotidienne :",
      erreur instanceof Error ? erreur.message : "inconnue"
    );
    return NextResponse.json({ erreur: "La tâche a échoué." }, { status: 500 });
  }
}