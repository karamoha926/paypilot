"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { estUuid } from "@/lib/uuid";

// Même règle que la validation des factures.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function enregistrerEmailClient(formData: FormData): Promise<void> {
  const idBrut = formData.get("facture");
  const emailBrut = formData.get("email");

  if (!estUuid(idBrut)) {
    redirect("/factures");
  }
  const retour = `/factures/relance?facture=${idBrut}`;

  const email = typeof emailBrut === "string" ? emailBrut.trim() : "";
  if (email.length > 320 || !EMAIL.test(email)) {
    redirect(`${retour}&erreur=email`);
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    redirect("/connexion");
  }

  // La protection RLS limite ces lectures et modifications
  // aux données de l'entreprise de l'utilisateur connecté.
  const { data: facture } = await supabase
    .from("invoices")
    .select("contact_id")
    .eq("id", idBrut)
    .maybeSingle();
  if (!facture) {
    redirect("/factures");
  }

  const { error } = await supabase
    .from("contacts")
    .update({ email })
    .eq("id", facture.contact_id);

  if (error) {
    console.error("Erreur enregistrement email :", error.code);
    redirect(`${retour}&erreur=enregistrement`);
  }

  revalidatePath("/factures/relance");
  redirect(retour);
}