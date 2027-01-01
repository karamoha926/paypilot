-- Empreinte du schema : a lancer dans l'editeur SQL de CHAQUE projet, puis a comparer.
-- Valeurs attendues : colonnes 65, regles_rls 20, nombre_index 22, tables_rls 7, declencheur 1.
select
  (select count(*) from information_schema.columns
     where table_schema = 'public') as colonnes,
  (select count(*) from pg_policies
     where schemaname = 'public') as regles_rls,
  (select count(*) from pg_indexes
     where schemaname = 'public') as nombre_index,
  (select count(*) from pg_tables
     where schemaname = 'public' and rowsecurity) as tables_rls,
  (select count(*) from pg_trigger
     where tgname = 'on_auth_user_created' and not tgisinternal) as declencheur;