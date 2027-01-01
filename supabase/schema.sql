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
    check (status in ('a_valider', 'envoi_en_cours', 'envoyee', 'echec', 'annulee', 'a_verifier')),
  scheduled_for date not null,
  sent_at timestamptz,
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now(),
  to_email text check (to_email is null or char_length(to_email) <= 320),
  subject text check (subject is null or char_length(subject) <= 300),
  is_test boolean not null default false,
  envoi_started_at timestamptz,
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
-- =====================================================================
-- NOTIFICATIONS INTERNES (cloche)
-- Elles sont creees par des declencheurs de la base, jamais par le navigateur.
-- =====================================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 60),
  data jsonb not null default '{}'::jsonb,
  dedup_key text check (dedup_key is null or char_length(dedup_key) <= 120),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create unique index notifications_dedup_idx
  on public.notifications (company_id, dedup_key) where dedup_key is not null;
create index notifications_company_created_idx
  on public.notifications (company_id, created_at desc);
create index notifications_company_unread_idx
  on public.notifications (company_id) where read_at is null;

alter table public.notifications enable row level security;

-- L'utilisateur lit ses notifications et peut seulement les marquer comme lues.
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert, update, delete on public.notifications to service_role;

create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())));
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (company_id in (select id from public.companies where owner_id = (select auth.uid())))
  with check (company_id in (select id from public.companies where owner_id = (select auth.uid())));

-- 1. Relance envoyee ou echec d'envoi
create or replace function public.notif_relance_statut()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_numero text;
  v_montant bigint;
  v_nom text;
begin
  select i.number, i.amount_cents, c.name
    into v_numero, v_montant, v_nom
  from public.invoices i
  join public.contacts c on c.id = i.contact_id and c.company_id = i.company_id
  where i.id = new.invoice_id and i.company_id = new.company_id;

  insert into public.notifications (company_id, kind, data)
  values (
    new.company_id,
    case new.status when 'envoyee' then 'relance_envoyee' else 'relance_echec' end,
    jsonb_build_object(
      'invoice_id', new.invoice_id,
      'step', new.step,
      'client', v_nom,
      'numero', v_numero,
      'amount_cents', v_montant,
      'to_email', new.to_email,
      'is_test', new.is_test,
      'erreur', left(coalesce(new.error_message, ''), 200)
    )
  );
  return new;
end
$$;

create trigger reminders_notif_statut
  after update of status on public.reminders
  for each row
  when (old.status is distinct from new.status and new.status in ('envoyee', 'echec'))
  execute function public.notif_relance_statut();

-- 2. Relances a valider : une notification par entreprise et par jour, mise a jour si d'autres arrivent
create or replace function public.notif_relances_a_valider()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (company_id, kind, data, dedup_key)
  select
    e.company_id,
    'relances_a_valider',
    jsonb_build_object('count', (
      select count(*) from public.reminders r
      where r.company_id = e.company_id and r.status = 'a_valider' and r.step <> 'j_plus_45'
    )),
    'relances-a-valider:' || to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD')
  from (
    select distinct company_id from nouvelles
    where status = 'a_valider' and step <> 'j_plus_45'
  ) e
  on conflict (company_id, dedup_key) where dedup_key is not null
  do update set data = excluded.data, read_at = null, created_at = now();
  return null;
end
$$;

create trigger reminders_notif_a_valider
  after insert on public.reminders
  referencing new table as nouvelles
  for each statement
  execute function public.notif_relances_a_valider();

-- 3. Paiement enregistre (facture client)
create or replace function public.notif_paiement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom text;
begin
  select c.name into v_nom
  from public.contacts c
  where c.id = new.contact_id and c.company_id = new.company_id;

  insert into public.notifications (company_id, kind, data)
  values (
    new.company_id,
    'paiement',
    jsonb_build_object(
      'invoice_id', new.id,
      'client', v_nom,
      'numero', new.number,
      'amount_cents', new.amount_cents
    )
  );
  return new;
end
$$;

create trigger invoices_notif_paiement
  after update of status on public.invoices
  for each row
  when (old.status = 'a_payer' and new.status = 'payee' and new.direction = 'a_encaisser')
  execute function public.notif_paiement();

-- 4. Incident de la verification du matin, ou echec du recapitulatif
create or replace function public.notif_daily_run()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ancien_statut text;
  v_ancien_recap text;
begin
  if tg_op = 'UPDATE' then
    v_ancien_statut := old.status;
    v_ancien_recap := old.recap_status;
  end if;

  if new.status = 'echec' and v_ancien_statut is distinct from 'echec' then
    insert into public.notifications (company_id, kind, data, dedup_key)
    values (
      new.company_id,
      'incident',
      jsonb_build_object('run_date', new.run_date),
      'incident:' || new.run_date::text
    )
    on conflict (company_id, dedup_key) where dedup_key is not null do nothing;
  end if;

  if new.recap_status = 'echec' and v_ancien_recap is distinct from 'echec' then
    insert into public.notifications (company_id, kind, data, dedup_key)
    values (
      new.company_id,
      'recap_echec',
      jsonb_build_object('run_date', new.run_date),
      'recap-echec:' || new.run_date::text
    )
    on conflict (company_id, dedup_key) where dedup_key is not null do nothing;
  end if;
  return new;
end
$$;

create trigger daily_runs_notif
  after insert or update on public.daily_runs
  for each row
  execute function public.notif_daily_run();

-- 5. Echeances du jour + nettoyage des notifications de plus de 90 jours (appelee par la tache du matin)
create or replace function public.maintenance_notifications(p_jour date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (company_id, kind, data, dedup_key)
  select
    i.company_id,
    'echeance',
    jsonb_build_object(
      'jour', p_jour,
      'a_encaisser_count', count(*) filter (where i.direction = 'a_encaisser'),
      'a_encaisser_cents', coalesce(sum(i.amount_cents) filter (where i.direction = 'a_encaisser'), 0),
      'a_payer_count', count(*) filter (where i.direction = 'a_payer'),
      'a_payer_cents', coalesce(sum(i.amount_cents) filter (where i.direction = 'a_payer'), 0)
    ),
    'echeance:' || p_jour::text
  from public.invoices i
  where i.status = 'a_payer' and i.due_date = p_jour
  group by i.company_id
  on conflict (company_id, dedup_key) where dedup_key is not null do nothing;

  delete from public.notifications where created_at < now() - interval '90 days';
end
$$;

-- Ces fonctions ne sont appelables ni par les visiteurs ni par les utilisateurs.
revoke execute on function public.notif_relance_statut() from public, anon, authenticated;
revoke execute on function public.notif_relances_a_valider() from public, anon, authenticated;
revoke execute on function public.notif_paiement() from public, anon, authenticated;
revoke execute on function public.notif_daily_run() from public, anon, authenticated;
revoke execute on function public.maintenance_notifications(date) from public, anon, authenticated;
grant execute on function public.maintenance_notifications(date) to service_role;

-- Temps reel : l'application est prevenue des qu'une notification arrive (la protection RLS s'applique).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end
$$;