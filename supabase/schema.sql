-- =====================================================================
-- Paypilot : schema complet de la base de donnees (etat final).
-- A executer UNE SEULE FOIS, dans l'editeur SQL d'un projet Supabase VIDE.
-- =====================================================================

do $$
begin
  if to_regclass('public.companies') is not null then
    raise exception 'Le schema existe deja : ce script est prevu pour un projet vide.';
  end if;
end
$$;

-- ---------------------------------------------------------------------
-- 1. ENTREPRISES (un compte = une entreprise)
-- ---------------------------------------------------------------------
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  created_at timestamptz not null default now(),
  terms_accepted_at timestamptz,
  terms_version text check (terms_version is null or char_length(terms_version) <= 40)
);

-- ---------------------------------------------------------------------
-- 2. CLIENTS ET FOURNISSEURS
-- ---------------------------------------------------------------------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null check (kind in ('client', 'fournisseur')),
  name text not null check (char_length(name) between 1 and 200),
  email text check (email is null or char_length(email) <= 320),
  created_at timestamptz not null default now(),
  unique (company_id, id)
);

create unique index contacts_unique_name_idx
  on public.contacts (company_id, kind, lower(name));
create index contacts_company_idx on public.contacts (company_id);

-- ---------------------------------------------------------------------
-- 3. FACTURES (montants en centimes ; le retard n'est jamais stocke)
-- ---------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  contact_id uuid not null,
  direction text not null check (direction in ('a_encaisser', 'a_payer')),
  number text not null check (char_length(btrim(number)) between 1 and 100),
  amount_cents bigint not null check (amount_cents > 0),
  issue_date date,
  due_date date not null,
  status text not null default 'a_payer' check (status in ('a_payer', 'payee')),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (status = 'a_payer' or paid_at is not null),
  foreign key (company_id, contact_id)
    references public.contacts (company_id, id) on delete restrict,
  unique (company_id, id),
  unique (company_id, contact_id, direction, number)
);

create unique index invoices_unique_number_idx
  on public.invoices (company_id, contact_id, direction, lower(number));
create index invoices_company_status_due_idx
  on public.invoices (company_id, status, due_date);

-- ---------------------------------------------------------------------
-- 4. RELANCES (une seule par facture et par palier)
-- ---------------------------------------------------------------------
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  invoice_id uuid not null,
  step text not null check (step in ('j_moins_3', 'j_plus_3', 'j_plus_15', 'j_plus_30', 'j_plus_45')),
  status text not null default 'a_valider'
    check (status in ('a_valider', 'envoi_en_cours', 'envoyee', 'echec', 'annulee')),
  scheduled_for date not null,
  sent_at timestamptz,
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now(),
  to_email text check (to_email is null or char_length(to_email) <= 320),
  subject text check (subject is null or char_length(subject) <= 300),
  is_test boolean not null default false,
  foreign key (company_id, invoice_id)
    references public.invoices (company_id, id) on delete cascade,
  unique (invoice_id, step)
);

create index reminders_company_status_idx on public.reminders (company_id, status);

-- ---------------------------------------------------------------------
-- 5. MESSAGES PERSONNALISES PAR L'ENTREPRISE
-- ---------------------------------------------------------------------
create table public.email_templates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  step text not null check (step in ('j_moins_3', 'j_plus_3', 'j_plus_15', 'j_plus_30', 'j_plus_45')),
  subject text not null check (char_length(subject) between 1 and 300),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  enabled boolean not null default true,
  unique (company_id, step)
);

-- ---------------------------------------------------------------------
-- 6. VERIFICATIONS QUOTIDIENNES (une ligne par entreprise et par jour)
-- ---------------------------------------------------------------------
create table public.daily_runs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  run_date date not null,
  status text not null default 'en_cours'
    check (status in ('en_cours', 'termine', 'echec')),
  prepared_count integer not null default 0,
  cancelled_count integer not null default 0,
  manual_count integer not null default 0,
  supplier_count integer not null default 0,
  recap_status text not null default 'non_necessaire'
    check (recap_status in ('non_necessaire', 'a_envoyer', 'envoi_en_cours', 'envoye', 'echec')),
  recap_message_id text,
  error_message text check (error_message is null or char_length(error_message) <= 500),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (company_id, run_date)
);

-- ---------------------------------------------------------------------
-- 7. PROTECTION RLS : activee sur toutes les tables
-- ---------------------------------------------------------------------
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.invoices enable row level security;
alter table public.reminders enable row level security;
alter table public.email_templates enable row level security;
alter table public.daily_runs enable row level security;

-- ---------------------------------------------------------------------
-- 8. DROITS : le visiteur n'a rien ; l'utilisateur connecte a le strict necessaire
-- ---------------------------------------------------------------------
revoke all on public.companies, public.contacts, public.invoices,
  public.reminders, public.email_templates, public.daily_runs
  from anon, authenticated;

grant select on public.companies to authenticated;
grant update (name) on public.companies to authenticated;
grant select, insert, update, delete on public.contacts to authenticated;
grant select, insert, update, delete on public.invoices to authenticated;
grant select, insert, update on public.reminders to authenticated;
grant select, insert, update, delete on public.email_templates to authenticated;
grant select (id, company_id, run_date, status, prepared_count, cancelled_count,
              manual_count, supplier_count, recap_status, started_at, finished_at)
  on public.daily_runs to authenticated;

-- ---------------------------------------------------------------------
-- 9. REGLES D'ACCES : chaque entreprise ne voit et ne modifie que ses donnees
-- ---------------------------------------------------------------------
create policy "companies_select_own" on public.companies
  for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "companies_update_own" on public.companies
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "contacts_select_own" on public.contacts
  for select to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "contacts_insert_own" on public.contacts
  for insert to authenticated
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "contacts_update_own" on public.contacts
  for update to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())))
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "contacts_delete_own" on public.contacts
  for delete to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));

create policy "invoices_select_own" on public.invoices
  for select to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "invoices_insert_own" on public.invoices
  for insert to authenticated
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "invoices_update_own" on public.invoices
  for update to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())))
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "invoices_delete_own" on public.invoices
  for delete to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));

create policy "reminders_select_own" on public.reminders
  for select to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "reminders_insert_own" on public.reminders
  for insert to authenticated
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "reminders_update_own" on public.reminders
  for update to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())))
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));

create policy "templates_select_own" on public.email_templates
  for select to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "templates_insert_own" on public.email_templates
  for insert to authenticated
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "templates_update_own" on public.email_templates
  for update to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())))
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "templates_delete_own" on public.email_templates
  for delete to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));

create policy "daily_runs_select_own" on public.daily_runs
  for select to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));

-- ---------------------------------------------------------------------
-- 10. INSCRIPTION : creation automatique de l'entreprise + acceptation des conditions
--     (heure du serveur). La fonction n'est appelable par aucun utilisateur.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  accepte boolean := coalesce((new.raw_user_meta_data ->> 'accepted_terms') = 'true', false);
begin
  insert into public.companies (owner_id, name, terms_accepted_at, terms_version)
  values (
    new.id,
    left(
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'company_name'), ''), 'Mon entreprise'),
      200
    ),
    case when accepte then now() else null end,
    case when accepte then left(coalesce(new.raw_user_meta_data ->> 'terms_version', ''), 40) else null end
  )
  on conflict (owner_id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
-- ---------------------------------------------------------------------
-- 11. DROITS DU SERVEUR (client administrateur : verifications du matin,
--     suppression de compte). Explicites pour ne dependre d'aucun reglage par defaut.
-- ---------------------------------------------------------------------
grant select, insert, update, delete on
  public.companies, public.contacts, public.invoices,
  public.reminders, public.email_templates, public.daily_runs
  to service_role;