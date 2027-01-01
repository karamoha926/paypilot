-- Alignement des droits du role authenticated sur le schema de reference.
-- La production conservait des droits par defaut (INSERT/DELETE/TRUNCATE,
-- REFERENCES, TRIGGER) en plus des droits voulus. TRUNCATE contourne la RLS :
-- on ne garde que le strict necessaire deja decrit dans supabase/schema.sql.
-- Sans effet sur les donnees ; rejouable.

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
