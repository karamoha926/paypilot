import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayInParis } from "@/lib/invoices/dates";
import { verifierSecretCron } from "@/lib/daily/auth";
import { executerTacheQuotidienne } from "@/lib/daily/executer";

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
    const resume = await executerTacheQuotidienne(
      createAdminClient(),
      todayInParis()
    );
    return NextResponse.json(resume);
  } catch (erreur) {
    console.error(
      "Erreur de la tâche quotidienne :",
      erreur instanceof Error ? erreur.message : "inconnue"
    );
    return NextResponse.json({ erreur: "La tâche a échoué." }, { status: 500 });
  }
}