-- Schema only. No identities, credentials, trust configuration or application data.
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated, service_role;
grant usage on schema private to authenticated;

-- Empty by design. A later auth-proof migration must establish the exact issuer,
-- audience and provider-controlled completed-login claims before enabling access.
create table private.auth_trust (
  issuer text primary key check (length(issuer) between 1 and 2048),
  audience text not null check (length(audience) between 1 and 2048),
  required_claims jsonb not null check (
    jsonb_typeof(required_claims) = 'object' and required_claims <> '{}'::jsonb
    and not (required_claims ?| array['user_metadata','iss','sub','aud','exp','role'])
  ),
  enabled boolean not null default false
);
alter table private.auth_trust enable row level security;
revoke all on private.auth_trust from public, anon, authenticated, service_role;

create function private.session_is_authorized() returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare claims jsonb := auth.jwt();
begin
  if claims is null or claims->>'role' is distinct from 'authenticated'
     or jsonb_typeof(claims->'iss') is distinct from 'string'
     or jsonb_typeof(claims->'sub') is distinct from 'string'
     or coalesce(claims->>'sub', '') = ''
     or jsonb_typeof(claims->'exp') is distinct from 'number' then
    return false;
  end if;
  if (claims->>'exp')::numeric <= extract(epoch from statement_timestamp()) then
    return false;
  end if;
  return exists (
    select 1 from private.auth_trust t
    where t.enabled and t.issuer = claims->>'iss'
      and ((jsonb_typeof(claims->'aud') = 'string' and t.audience = claims->>'aud')
        or (jsonb_typeof(claims->'aud') = 'array' and (claims->'aud') ? t.audience))
      and claims @> t.required_claims
  );
end;
$$;
revoke all on function private.session_is_authorized() from public, anon, authenticated, service_role;
grant execute on function private.session_is_authorized() to authenticated;

create function private.is_timezone(value text) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from pg_catalog.pg_timezone_names
    where name = value and (name = 'UTC' or name like '%/%')
      and name not like 'posix/%' and name not like 'right/%');
$$;
revoke all on function private.is_timezone(text) from public, anon, authenticated, service_role;
grant execute on function private.is_timezone(text) to authenticated;

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := statement_timestamp();
  return new;
end;
$$;
revoke all on function private.touch_updated_at() from public, anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_issuer text not null check (length(auth_issuer) between 1 and 2048),
  auth_subject text not null check (length(auth_subject) between 1 and 2048),
  display_name text not null default '' check (length(display_name) <= 80),
  timezone text not null check (private.is_timezone(timezone)),
  theme text not null default 'system' check (theme in ('light','dark','system')),
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (auth_issuer, auth_subject)
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated, service_role;
grant select on public.profiles to authenticated;
-- Zone changes require an audited command; identity/provisioning is never client writable.
grant update (display_name, theme) on public.profiles to authenticated;
create policy own_profile_read on public.profiles for select to authenticated using (
  (select private.session_is_authorized())
  and auth_issuer = (select auth.jwt()->>'iss')
  and auth_subject = (select auth.jwt()->>'sub')
);
create policy own_profile_update on public.profiles for update to authenticated using (
  (select private.session_is_authorized())
  and auth_issuer = (select auth.jwt()->>'iss')
  and auth_subject = (select auth.jwt()->>'sub')
) with check (
  (select private.session_is_authorized())
  and auth_issuer = (select auth.jwt()->>'iss')
  and auth_subject = (select auth.jwt()->>'sub')
);

-- Invoker rights: own-profile RLS is evaluated without a recursive profile policy.
create function private.current_profile_id() returns uuid
language sql stable set search_path = '' as $$
  select id from public.profiles
  where auth_issuer = (select auth.jwt()->>'iss')
    and auth_subject = (select auth.jwt()->>'sub');
$$;
revoke all on function private.current_profile_id() from public, anon, authenticated, service_role;
grant execute on function private.current_profile_id() to authenticated;

create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  confetti boolean not null default true,
  sound boolean not null default false,
  haptics boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.timezone_changes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  old_zone text not null check (private.is_timezone(old_zone)),
  new_zone text not null check (private.is_timezone(new_zone)),
  effective_at timestamptz not null default now(),
  check (old_zone <> new_zone)
);
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  icon text not null default 'check' check (icon ~ '^[a-z][a-z0-9-]{0,63}$'),
  color_token text not null default 'green' check (color_token in ('green','purple','blue','orange','pink','neutral')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create table public.habit_settings_history (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null,
  user_id uuid not null,
  effective_from date not null check (isfinite(effective_from)),
  effective_until date check (isfinite(effective_until)),
  active boolean not null default true,
  tracking_type text not null check (tracking_type in ('boolean','counter')),
  daily_target integer not null check (daily_target > 0),
  unit text check (length(btrim(unit)) between 1 and 40),
  created_at timestamptz not null default now(),
  foreign key (habit_id, user_id) references public.habits(id, user_id) on delete cascade,
  unique (id, habit_id, user_id, daily_target, tracking_type),
  check (effective_until is null or effective_until > effective_from),
  check (tracking_type <> 'boolean' or daily_target = 1),
  exclude using gist (habit_id extensions.gist_uuid_ops with =,
    daterange(effective_from, effective_until, '[)') with &&)
);
create table public.habit_progress (
  habit_id uuid not null,
  user_id uuid not null,
  local_date date not null check (isfinite(local_date)),
  settings_version_id uuid not null,
  -- Manual progress stays separate from integration_daily_totals. A future
  -- projection command must use the documented max-overlap rule, never add them.
  progress_count integer not null default 0,
  target_snapshot integer not null check (target_snapshot > 0),
  tracking_type_snapshot text not null check (tracking_type_snapshot in ('boolean','counter')),
  recorded_timezone text not null check (private.is_timezone(recorded_timezone)),
  version bigint not null default 1 check (version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (habit_id, local_date),
  foreign key (habit_id, user_id) references public.habits(id, user_id) on delete cascade,
  foreign key (settings_version_id, habit_id, user_id, target_snapshot, tracking_type_snapshot)
    references public.habit_settings_history(id, habit_id, user_id, daily_target, tracking_type),
  check (progress_count between 0 and target_snapshot),
  check (tracking_type_snapshot <> 'boolean' or target_snapshot = 1)
);

-- Snapshot FKs enforce type/target; interval eligibility needs this additional check.
-- History writes remain trusted-only and must lock the parent in future commands.
create function private.check_progress_settings() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.habit_settings_history s
    where s.id = new.settings_version_id and s.habit_id = new.habit_id
      and s.user_id = new.user_id and s.active
      and new.local_date >= s.effective_from
      and (s.effective_until is null or new.local_date < s.effective_until)) then
    raise exception 'Progress requires active dated settings' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function private.check_progress_settings() from public, anon, authenticated, service_role;
create trigger check_progress_settings before insert or update on public.habit_progress
  for each row execute function private.check_progress_settings();

create table public.mutation_receipts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid not null,
  operation text not null check (length(operation) between 1 and 80),
  payload_fingerprint text not null check (length(payload_fingerprint) between 1 and 256),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  recorded_date date not null check (isfinite(recorded_date)),
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);
create table public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('bug','suggestion','other')),
  title text not null check (length(btrim(title)) between 1 and 160),
  description text not null check (length(btrim(description)) between 1 and 10000),
  reproduction_steps text check (length(reproduction_steps) <= 10000),
  diagnostics_consent boolean not null default false,
  sanitized_diagnostics jsonb,
  private_attachment_reference text check (length(private_attachment_reference) <= 1024),
  status text not null default 'new' check (status in ('new','reviewing','resolved','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sanitized_diagnostics is null or
    (diagnostics_consent and jsonb_typeof(sanitized_diagnostics) = 'object'))
);

create index timezone_changes_owner on public.timezone_changes(user_id, effective_at);
create index habits_owner_order on public.habits(user_id, sort_order);
create index habit_settings_owner on public.habit_settings_history(user_id, habit_id, effective_from);
create index habit_progress_owner_date on public.habit_progress(user_id, local_date);
create index habit_progress_settings on public.habit_progress(settings_version_id);
create index feedback_owner on public.feedback_reports(user_id, created_at);

do $$ declare relation text; begin
  foreach relation in array array['user_preferences','timezone_changes','habits',
    'habit_settings_history','habit_progress','mutation_receipts','feedback_reports'] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', relation);
    execute format('grant select on public.%I to authenticated', relation);
    execute format('create policy own_read on public.%I for select to authenticated using
      (user_id = (select private.current_profile_id()))', relation);
  end loop;
  foreach relation in array array['profiles','user_preferences','habits','habit_progress','feedback_reports'] loop
    execute format('create trigger touch_updated_at before update on public.%I
      for each row execute function private.touch_updated_at()', relation);
  end loop;
end $$;
grant update (confetti, sound, haptics) on public.user_preferences to authenticated;
create policy own_preferences_update on public.user_preferences for update to authenticated
  using (user_id = (select private.current_profile_id()))
  with check (user_id = (select private.current_profile_id()));

-- No raw client INSERT/DELETE or trusted-state UPDATE grants. No write RPCs yet.
