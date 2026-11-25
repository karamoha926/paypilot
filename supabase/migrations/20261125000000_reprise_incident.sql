-- CHECK avant migration (valeurs déduites du code, aucun DDL n'est versionné) :
--   a_valider, envoi_en_cours, envoyee, echec, annulee
-- CHECK après migration : les mêmes valeurs + a_verifier, aucune valeur retirée.
-- Attention : le nom réel de la contrainte peut différer de reminders_status_check.
-- À vérifier sur la base avant d'appliquer ce fichier.

alter table public.reminders
  add column if not exists envoi_started_at timestamptz;

alter table public.reminders
  drop constraint if exists reminders_status_check;

alter table public.reminders
  add constraint reminders_status_check
  check (status in (
    'a_valider',
    'envoi_en_cours',
    'envoyee',
    'echec',
    'annulee',
    'a_verifier'
  ));

comment on column public.reminders.envoi_started_at is
  'Horodatage de la reservation envoi_en_cours, utilise pour le TTL de reprise. Les lignes NULL restent NULL et passent en verification manuelle.';
