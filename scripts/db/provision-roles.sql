\set ON_ERROR_STOP on
\getenv migration_password MIGRATION_DB_PASSWORD
\getenv runtime_password RUNTIME_DB_PASSWORD
DO $$ BEGIN
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='spacium_migrator') THEN
  CREATE ROLE spacium_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
 END IF;
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='spacium_runtime') THEN
  CREATE ROLE spacium_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
 END IF;
END $$;
ALTER ROLE spacium_migrator PASSWORD :'migration_password';
ALTER ROLE spacium_runtime PASSWORD :'runtime_password';
GRANT USAGE,CREATE ON SCHEMA public TO spacium_migrator;
GRANT USAGE ON SCHEMA public TO spacium_runtime;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
DO $$ DECLARE relation text; BEGIN
 FOREACH relation IN ARRAY ARRAY['projects','library_items','flyway_schema_history'] LOOP
  IF to_regclass('public.'||relation) IS NOT NULL THEN
   EXECUTE format('ALTER TABLE public.%I OWNER TO spacium_migrator',relation);
  END IF;
 END LOOP;
END $$;
