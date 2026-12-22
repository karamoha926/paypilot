import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { lirePrenom } from "@/lib/dashboard/situation";
import NavigationApplication from "./navigation-application";

/** Affiche la navigation seulement pour une personne connectée (décidé côté serveur : pas de saut à l'écran). */
export default async function NavigationServeur() {
  // Sans cookie de session, inutile d'interroger la base.
  const jar = await cookies();
  if (!jar.getAll().some((c) => c.name.includes("-auth-token"))) return null;

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: entreprise } = await supabase
    .from("companies")
    .select("name")
    .eq("owner_id", data.user.id)
    .maybeSingle();

  return (
    <NavigationApplication
      prenom={lirePrenom(data.user.user_metadata)}
      entreprise={entreprise?.name ?? "Mon entreprise"}
      email={data.user.email ?? null}
    />
  );
}