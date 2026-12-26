-- Migration : notifications internes.
-- A executer UNE SEULE FOIS, sur un projet qui a deja le schema de base.
do $$
begin
  if to_regclass('public.notifications') is not null then
    raise exception 'La table notifications existe deja : cette migration a deja ete appliquee.';
  end if;
end
$$;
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