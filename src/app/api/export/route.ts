import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { lireTout } from "@/lib/supabase/lire-tout";
import { construireExport, nomFichierExport } from "@/lib/compte/export";
import { lirePrenom } from "@/lib/dashboard/situation";

export async function GET() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return NextResponse.json({ erreur: "Non connecté." }, { status: 401 });
  }

  try {
    // La protection RLS limite toutes ces lectures aux données de l'entreprise connectée.
    const { data: entreprise } = await supabase
      .from("companies")
      .select("id, name, created_at, terms_accepted_at, terms_version")
      .eq("owner_id", auth.user.id)
      .maybeSingle();

    const contacts = await lireTout((debut, fin) =>
      supabase
        .from("contacts")
        .select("id, kind, name, email, created_at")
        .order("id")
        .range(debut, fin)
    );
    const factures = await lireTout((debut, fin) =>
      supabase
        .from("invoices")
        .select(
          "id, contact_id, direction, number, amount_cents, issue_date, due_date, status, paid_at, created_at"
        )
        .order("id")
        .range(debut, fin)
    );
    const relances = await lireTout((debut, fin) =>
      supabase
        .from("reminders")
        .select(
          "id, invoice_id, step, status, scheduled_for, sent_at, to_email, subject, is_test, error_message, created_at"
        )
        .order("id")
        .range(debut, fin)
    );
    const modeles = await lireTout((debut, fin) =>
      supabase
        .from("email_templates")
        .select("step, subject, body, enabled, created_at, updated_at")
        .order("step")
        .range(debut, fin)
    );
    const verifications = await lireTout((debut, fin) =>
      supabase
        .from("daily_runs")
        .select(
          "run_date, status, prepared_count, cancelled_count, manual_count, supplier_count, recap_status, started_at, finished_at"
        )
        .order("run_date")
        .range(debut, fin)
    );

    const exporteLe = new Date().toISOString();
    const corps = JSON.stringify(
      construireExport(
        {
          compte: {
            email: auth.user.email ?? null,
            prenom: lirePrenom(auth.user.user_metadata),
          },
          entreprise,
          contacts,
          factures,
          relances,
          modeles,
          verifications,
        },
        exporteLe
      ),
      null,
      2
    );

    return new NextResponse(corps, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${nomFichierExport(exporteLe)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (erreur) {
    console.error(
      "Erreur d'export :",
      erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
    );
    return NextResponse.json({ erreur: "L'export a échoué." }, { status: 500 });
  }
}