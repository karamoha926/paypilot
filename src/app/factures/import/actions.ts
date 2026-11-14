"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { lireTout } from "@/lib/supabase/lire-tout";
import {
  lireFacturesCsv,
  type LigneEnErreur,
  type LigneValide,
} from "@/lib/invoices/import/lecture";
import {
  cleContact,
  cleFacture,
  contactsAPreparer,
  kindPourDirection,
  separerDoublons,
} from "@/lib/invoices/import/preparation";

export type ChoixType = "colonne" | "a_encaisser" | "a_payer";

export type ApercuImport =
  | { ok: false; message: string }
  | {
      ok: true;
      aImporter: number;
      exemples: {
        ligne: number;
        nom: string;
        numero: string;
        montantCents: number;
        echeance: string;
        type: string;
      }[];
      erreurs: LigneEnErreur[];
      totalErreurs: number;
      colonnesIgnorees: string[];
    };

export type ResultatImport = {
  ok: boolean;
  message: string;
  importees: number;
  ignorees: number;
};

const TAILLE_MAX = 700_000;
const MAX_ERREURS_AFFICHEES = 100;

type Client = Awaited<ReturnType<typeof createClient>>;

type Preparation =
  | { ok: false; message: string }
  | {
      ok: true;
      supabase: Client;
      companyId: string;
      nouvelles: LigneValide[];
      erreurs: LigneEnErreur[];
      colonnesIgnorees: string[];
    };

/** Lit, valide et compare le fichier. Utilisé par la vérification ET par l'import. */
async function preparerImport(texte: unknown, choix: unknown): Promise<Preparation> {
  if (typeof texte !== "string" || texte.trim().length === 0) {
    return { ok: false, message: "Le fichier est vide." };
  }
  if (texte.length > TAILLE_MAX) {
    return { ok: false, message: "Ce fichier est trop volumineux (700 Ko maximum)." };
  }
  const directionParDefaut =
    choix === "a_encaisser" || choix === "a_payer" ? choix : null;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) {
    return {
      ok: false,
      message: "Votre session a expiré. Reconnectez-vous puis réessayez.",
    };
  }

  // La protection RLS limite toutes ces lectures aux données de l'entreprise connectée.
  const { data: entreprise } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_id", auth.user.id)
    .maybeSingle();
  if (!entreprise) {
    return { ok: false, message: "Votre entreprise est introuvable. Contactez le support." };
  }
  const companyId = entreprise.id as string;

  const lecture = lireFacturesCsv(texte, { directionParDefaut });
  if (!lecture.ok) return lecture;

  // Factures déjà présentes dans le compte (payées ou non).
  const existantes = (await lireTout((debut, fin) =>
    supabase
      .from("invoices")
      .select("direction, number, contacts(name)")
      .eq("company_id", companyId)
      .order("id")
      .range(debut, fin)
  )) as {
    direction: string;
    number: string;
    contacts: { name: string } | { name: string }[] | null;
  }[];

  const cles = new Set<string>();
  for (const f of existantes) {
    const contact = Array.isArray(f.contacts) ? f.contacts[0] : f.contacts;
    if (contact) cles.add(cleFacture(f.direction, contact.name, f.number));
  }

  const { nouvelles, doublons } = separerDoublons(lecture.valides, cles);

  return {
    ok: true,
    supabase,
    companyId,
    nouvelles,
    erreurs: [...lecture.erreurs, ...doublons],
    colonnesIgnorees: lecture.colonnesIgnorees,
  };
}

export async function analyserImport(
  texte: string,
  choix: ChoixType
): Promise<ApercuImport> {
  try {
    const prep = await preparerImport(texte, choix);
    if (!prep.ok) return prep;

    const erreurs = [...prep.erreurs].sort((a, b) => a.ligne - b.ligne);
    return {
      ok: true,
      aImporter: prep.nouvelles.length,
      exemples: prep.nouvelles.slice(0, 5).map((n) => ({
        ligne: n.ligne,
        nom: n.valeurs.contactName,
        numero: n.valeurs.number,
        montantCents: n.valeurs.amountCents,
        echeance: n.valeurs.dueDate,
        type: n.valeurs.direction,
      })),
      erreurs: erreurs.slice(0, MAX_ERREURS_AFFICHEES),
      totalErreurs: erreurs.length,
      colonnesIgnorees: prep.colonnesIgnorees,
    };
  } catch (erreur) {
    console.error(
      "Erreur d'analyse de l'import :",
      erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
    );
    return { ok: false, message: "La vérification a échoué. Réessayez dans un instant." };
  }
}

export async function importerFactures(
  texte: string,
  choix: ChoixType
): Promise<ResultatImport> {
  const echec = (message: string): ResultatImport => ({
    ok: false,
    message,
    importees: 0,
    ignorees: 0,
  });
  const echecTotal = () =>
    echec("L'import a échoué. Aucune facture n'a été enregistrée. Réessayez dans un instant.");

  try {
    // Le serveur relit et revalide tout : il ne se fie jamais à l'aperçu.
    const prep = await preparerImport(texte, choix);
    if (!prep.ok) return echec(prep.message);

    const { supabase, companyId, nouvelles, erreurs } = prep;
    if (nouvelles.length === 0) {
      return echec(
        "Aucune facture à importer : toutes les lignes sont en erreur ou déjà présentes."
      );
    }

    const voulus = contactsAPreparer(nouvelles);

    const chargerContacts = async () => {
      const lignes = (await lireTout((debut, fin) =>
        supabase
          .from("contacts")
          .select("id, kind, name, email")
          .eq("company_id", companyId)
          .order("id")
          .range(debut, fin)
      )) as { id: string; kind: string; name: string; email: string | null }[];
      return new Map(lignes.map((c) => [cleContact(c.kind, c.name), c]));
    };

    // 1. Clients et fournisseurs : retrouvés ou créés, une seule fois chacun.
    let contacts = await chargerContacts();
    const manquants = voulus.filter(
      (c) => !contacts.has(cleContact(c.kind, c.name))
    );
    if (manquants.length > 0) {
      const { error } = await supabase.from("contacts").insert(
        manquants.map((c) => ({
          company_id: companyId,
          kind: c.kind,
          name: c.name,
          email: c.email,
        }))
      );
      // 23505 : un autre envoi les a créés entre-temps, on relit simplement.
      if (error && error.code !== "23505") {
        console.error("Erreur création contacts :", error.code);
        return echecTotal();
      }
      contacts = await chargerContacts();
    }

    // 2. La dernière adresse email du fichier fait foi.
    for (const voulu of voulus) {
      const existant = contacts.get(cleContact(voulu.kind, voulu.name));
      if (existant && voulu.email && voulu.email !== existant.email) {
        const { error } = await supabase
          .from("contacts")
          .update({ email: voulu.email })
          .eq("id", existant.id);
        if (error) console.error("Erreur mise à jour email :", error.code);
      }
    }

    // 3. Les factures : UN SEUL enregistrement groupé, tout ou rien.
    const lignesFactures = [];
    for (const n of nouvelles) {
      const v = n.valeurs;
      const contact = contacts.get(
        cleContact(kindPourDirection(v.direction), v.contactName)
      );
      if (!contact) return echecTotal();
      lignesFactures.push({
        company_id: companyId,
        contact_id: contact.id,
        direction: v.direction,
        number: v.number,
        amount_cents: v.amountCents,
        issue_date: v.issueDate,
        due_date: v.dueDate,
      });
    }

    const { data, error } = await supabase
      .from("invoices")
      .insert(lignesFactures)
      .select("id");

    if (error) {
      if (error.code === "23505") {
        return echec(
          "Une facture de ce fichier existe déjà (elle vient peut-être d'être ajoutée). Aucune facture n'a été enregistrée : relancez la vérification."
        );
      }
      console.error("Erreur import factures :", error.code);
      return echecTotal();
    }

    revalidatePath("/factures");
    revalidatePath("/");

    const importees = data?.length ?? nouvelles.length;
    return {
      ok: true,
      message: `${importees} facture${importees > 1 ? "s" : ""} importée${importees > 1 ? "s" : ""}.`,
      importees,
      ignorees: erreurs.length,
    };
  } catch (erreur) {
    console.error(
      "Erreur de l'import :",
      erreur instanceof Error ? erreur.message.slice(0, 200) : "inconnue"
    );
    return echecTotal();
  }
}