-- Baseline reconstituée uniquement depuis schema-export/*.csv (lecture seule).
-- Non reconstituables depuis ces exports : les index autres que ceux créés par
-- les contraintes PRIMARY KEY / UNIQUE, et les triggers. À compléter depuis un
-- dump de schéma si la prod en contient.
-- RLS : relforcerowsecurity = false sur les six tables, donc pas de FORCE.

create table public.companies (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null,
  name text not null,
  created_at timestamptz not null default now()
);

create table public.contacts (
  id uuid not null default gen_random_uuid(),
  company_id uuid not null,
  kind text not null,
  name text not null,
  email text,
  created_at timestamptz not null default now()
);

create table public.daily_runs (
  id uuid not null default gen_random_uuid(),
  company_id uuid not null,
  run_date date not null,
  status text not null default 'en_cours'::text,
  prepared_count integer not null default 0,
  cancelled_count integer not null default 0,
  manual_count integer not null default 0,
  supplier_count integer not null default 0,
  recap_status text not null default 'non_necessaire'::text,
  recap_message_id text,
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table public.email_templates (
  id uuid not null default gen_random_uuid(),
  company_id uuid not null,
  step text not null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  enabled boolean not null default true
);

create table public.invoices (
  id uuid not null default gen_random_uuid(),
  company_id uuid not null,
  contact_id uuid not null,
  direction text not null,
  number text not null,
  amount_cents bigint not null,
  issue_date date,
  due_date date not null,
  status text not null default 'a_payer'::text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.reminders (
  id uuid not null default gen_random_uuid(),
  company_id uuid not null,
  invoice_id uuid not null,
  step text not null,
  status text not null default 'a_valider'::text,
  scheduled_for date not null,
  sent_at timestamptz,
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now(),
  to_email text,
  subject text,
  is_test boolean not null default false
);

alter table public.companies
  add constraint companies_pkey primary key (id),
  add constraint companies_owner_id_key unique (owner_id),
  add constraint companies_name_check check (((char_length(name) >= 1) AND (char_length(name) <= 200))),
  add constraint companies_owner_id_fkey foreign key (owner_id) references auth.users(id) on delete cascade;

alter table public.contacts
  add constraint contacts_pkey primary key (id),
  add constraint contacts_company_id_id_key unique (company_id, id),
  add constraint contacts_name_check check (((char_length(name) >= 1) AND (char_length(name) <= 200))),
  add constraint contacts_email_check check (((email IS NULL) OR (char_length(email) <= 320))),
  add constraint contacts_kind_check check ((kind = ANY (ARRAY['client'::text, 'fournisseur'::text]))),
  add constraint contacts_company_id_fkey foreign key (company_id) references public.companies(id) on delete cascade;

alter table public.daily_runs
  add constraint daily_runs_pkey primary key (id),
  add constraint daily_runs_company_id_run_date_key unique (company_id, run_date),
  add constraint daily_runs_status_check check ((status = ANY (ARRAY['en_cours'::text, 'termine'::text, 'echec'::text]))),
  add constraint daily_runs_recap_status_check check ((recap_status = ANY (ARRAY['non_necessaire'::text, 'a_envoyer'::text, 'envoi_en_cours'::text, 'envoye'::text, 'echec'::text]))),
  add constraint daily_runs_error_message_check check (((error_message IS NULL) OR (char_length(error_message) <= 500))),
  add constraint daily_runs_company_id_fkey foreign key (company_id) references public.companies(id) on delete cascade;

alter table public.email_templates
  add constraint email_templates_pkey primary key (id),
  add constraint email_templates_company_id_step_key unique (company_id, step),
  add constraint email_templates_step_check check ((step = ANY (ARRAY['j_moins_3'::text, 'j_plus_3'::text, 'j_plus_15'::text, 'j_plus_30'::text, 'j_plus_45'::text]))),
  add constraint email_templates_subject_check check (((char_length(subject) >= 1) AND (char_length(subject) <= 300))),
  add constraint email_templates_body_check check (((char_length(body) >= 1) AND (char_length(body) <= 10000))),
  add constraint email_templates_company_id_fkey foreign key (company_id) references public.companies(id) on delete cascade;

alter table public.invoices
  add constraint invoices_pkey primary key (id),
  add constraint invoices_company_id_id_key unique (company_id, id),
  add constraint invoices_company_id_contact_id_direction_number_key unique (company_id, contact_id, direction, number),
  add constraint invoices_direction_check check ((direction = ANY (ARRAY['a_encaisser'::text, 'a_payer'::text]))),
  add constraint invoices_status_check check ((status = ANY (ARRAY['a_payer'::text, 'payee'::text]))),
  add constraint invoices_check check (((status = 'a_payer'::text) OR (paid_at IS NOT NULL))),
  add constraint invoices_amount_cents_check check ((amount_cents > 0)),
  add constraint invoices_number_check check (((char_length(btrim(number)) >= 1) AND (char_length(btrim(number)) <= 100))),
  add constraint invoices_company_id_fkey foreign key (company_id) references public.companies(id) on delete cascade,
  add constraint invoices_company_id_contact_id_fkey foreign key (company_id, contact_id) references public.contacts(company_id, id) on delete restrict;

alter table public.reminders
  add constraint reminders_pkey primary key (id),
  add constraint reminders_invoice_id_step_key unique (invoice_id, step),
  add constraint reminders_status_check check ((status = ANY (ARRAY['a_valider'::text, 'envoi_en_cours'::text, 'envoyee'::text, 'echec'::text, 'annulee'::text]))),
  add constraint reminders_step_check check ((step = ANY (ARRAY['j_moins_3'::text, 'j_plus_3'::text, 'j_plus_15'::text, 'j_plus_30'::text, 'j_plus_45'::text]))),
  add constraint reminders_subject_check check (((subject IS NULL) OR (char_length(subject) <= 300))),
  add constraint reminders_to_email_check check (((to_email IS NULL) OR (char_length(to_email) <= 320))),
  add constraint reminders_company_id_fkey foreign key (company_id) references public.companies(id) on delete cascade,
  add constraint reminders_company_id_invoice_id_fkey foreign key (company_id, invoice_id) references public.invoices(company_id, id) on delete cascade;

alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.daily_runs enable row level security;
alter table public.email_templates enable row level security;
alter table public.invoices enable row level security;
alter table public.reminders enable row level security;

create policy "companies_select_own" on public.companies
  for select to authenticated
  using ((owner_id = ( SELECT auth.uid() AS uid)));

create policy "companies_update_own" on public.companies
  for update to authenticated
  using ((owner_id = ( SELECT auth.uid() AS uid)))
  with check ((owner_id = ( SELECT auth.uid() AS uid)));

create policy "contacts_select_own" on public.contacts
  for select to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "contacts_insert_own" on public.contacts
  for insert to authenticated
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "contacts_update_own" on public.contacts
  for update to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))))
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "contacts_delete_own" on public.contacts
  for delete to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "invoices_select_own" on public.invoices
  for select to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "invoices_insert_own" on public.invoices
  for insert to authenticated
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "invoices_update_own" on public.invoices
  for update to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))))
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "invoices_delete_own" on public.invoices
  for delete to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "reminders_select_own" on public.reminders
  for select to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "reminders_insert_own" on public.reminders
  for insert to authenticated
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "reminders_update_own" on public.reminders
  for update to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))))
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "templates_select_own" on public.email_templates
  for select to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "templates_insert_own" on public.email_templates
  for insert to authenticated
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "templates_update_own" on public.email_templates
  for update to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))))
  with check ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

create policy "templates_delete_own" on public.email_templates
  for delete to authenticated
  using ((company_id IN ( SELECT companies.id
   FROM companies
  WHERE (companies.owner_id = ( SELECT auth.uid() AS uid)))));

-- Fonction exportée de la prod (schema-export/fonctions.csv).
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.companies (owner_id, name)
  values (
    new.id,
    left(
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'company_name'), ''), 'Mon entreprise'),
      200
    )
  )
  on conflict (owner_id) do nothing;
  return new;
end;
$function$
;

-- Trigger supposé, à vérifier contre la prod : motif standard Supabase.
-- Sa définition exacte n'était pas présente dans l'export CSV.
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
