import { createClient } from "@supabase/supabase-js";

/**
 * Connexion ADMINISTRATEUR à Supabase : elle contourne la protection RLS.
 * À utiliser UNIQUEMENT dans du code serveur sans utilisateur connecté
 * (la tâche quotidienne). Ne jamais l'importer dans un composant du navigateur.
 * Chaque requête qui l'utilise doit être restreinte à UNE entreprise.
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("Le client administrateur est réservé au serveur.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!url || !cle) {
    throw new Error("Configuration Supabase serveur incomplète.");
  }

  return createClient(url, cle, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}