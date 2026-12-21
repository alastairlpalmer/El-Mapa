-- Minimal stand-in for the parts of Supabase that the migration needs.
-- ONLY for checking the SQL on a plain Postgres when Docker / local Supabase
-- is not available. Never run this against a Supabase database.
--
-- Usage (empty scratch database):
--   psql -v ON_ERROR_STOP=1 -d scratch -f tests/db/plain-postgres/auth_stub.sql
--   psql -v ON_ERROR_STOP=1 -d scratch -f supabase/migrations/<timestamp>_initial_schema.sql
--   psql -v ON_ERROR_STOP=1 -d scratch -f tests/db/plain-postgres/rls_checks.sql

do $$
begin
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;

create schema auth;
grant usage on schema auth to anon, authenticated, service_role;

create table auth.users (
  id    uuid primary key default gen_random_uuid(),
  email text unique
);

-- Same contract as Supabase: the user id is the "sub" claim of the request JWT.
create function auth.uid() returns uuid
language sql stable
as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;
