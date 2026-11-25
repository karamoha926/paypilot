import type { SupabaseClient } from "@supabase/supabase-js";

export type Appel = {
  table: string;
  methode: "select" | "insert" | "update" | "upsert";
  valeurs?: unknown;
  options?: unknown;
  filtres: Record<string, unknown[]>;
  intervalle?: [number, number];
  selection?: string;
};

export type Resultat = {
  data: unknown;
  error: { code?: string } | null;
};

export type Regle = (appel: Appel) => Resultat | Promise<Resultat>;

class Requete implements PromiseLike<Resultat> {
  constructor(
    private readonly regle: Regle,
    private readonly appel: Appel
  ) {}

  select(champs?: string): this {
    if (champs !== undefined) this.appel.selection = champs;
    return this;
  }

  single(): this {
    return this;
  }

  maybeSingle(): this {
    return this;
  }

  order(): this {
    return this;
  }

  range(debut: number, fin: number): this {
    this.appel.intervalle = [debut, fin];
    return this;
  }

  eq(colonne: string, valeur: unknown): this {
    (this.appel.filtres[colonne] ??= []).push(valeur);
    return this;
  }

  in(colonne: string, valeurs: unknown[]): this {
    (this.appel.filtres[colonne] ??= []).push(valeurs);
    return this;
  }

  lte(colonne: string, valeur: unknown): this {
    (this.appel.filtres[colonne] ??= []).push({ lte: valeur });
    return this;
  }

  then<TResult1 = Resultat, TResult2 = never>(
    onfulfilled?: ((value: Resultat) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.regle(this.appel)).then(onfulfilled, onrejected);
  }
}

export function fauxAdmin(
  regle: Regle,
  proprietaire: { email?: string | null; erreur?: { code?: string } } = {},
  utilisateur: { id: string; email?: string | null } | null = null
): { admin: SupabaseClient; appels: Appel[] } {
  const appels: Appel[] = [];

  function creer(
    table: string,
    methode: Appel["methode"],
    valeurs?: unknown,
    options?: unknown
  ): Requete {
    const appel: Appel = {
      table,
      methode,
      filtres: {},
      ...(valeurs === undefined ? {} : { valeurs }),
      ...(options === undefined ? {} : { options }),
    };
    appels.push(appel);
    return new Requete(regle, appel);
  }

  const table = (nom: string) => ({
    select: (champs?: string) => creer(nom, "select").select(champs),
    insert: (valeurs: unknown) => creer(nom, "insert", valeurs),
    update: (valeurs: unknown) => creer(nom, "update", valeurs),
    upsert: (valeurs: unknown, options?: unknown) =>
      creer(nom, "upsert", valeurs, options),
  });

  const admin = {
    from: table,
    auth: {
      getUser: async () => ({ data: { user: utilisateur }, error: null }),
      admin: {
        getUserById: async () => ({
          data: {
            user:
              proprietaire.email === undefined
                ? { email: "proprietaire@exemple.fr" }
                : { email: proprietaire.email },
          },
          error: proprietaire.erreur ?? null,
        }),
      },
    },
  } as unknown as SupabaseClient;

  return { admin, appels };
}
