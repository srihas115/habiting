-- DISPOSABLE LOCAL POSTGRES ONLY. Supabase supplies these roles/functions itself.
-- No LOGIN roles, passwords, tokens, network listeners or hosted settings.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create schema private;
grant usage on schema auth to anon, authenticated, service_role;
create function auth.jwt() returns jsonb language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true), '')::jsonb;
$$;
-- Reproduce Supabase's legacy automatic grants, to catch missing revocations.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema private grant all on tables to anon, authenticated, service_role;
