-- Storage for the existing adapter/repository contract, not an activated worker.
create table public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('github','wakatime','strava','fitbit','anki','duolingo','leetcode')),
  external_account_id text not null check (length(external_account_id) between 1 and 512),
  status text not null check (status in ('connected','reauthorize','disconnected')),
  generation bigint not null default 1 check (generation > 0),
  timezone text not null check (private.is_timezone(timezone)),
  scopes text[] not null default '{}',
  connected_at timestamptz not null default now(),
  disconnected_at timestamptz,
  last_successful_sync_at timestamptz,
  unique (id, user_id),
  unique (id, user_id, provider),
  unique (user_id, provider, external_account_id),
  check ((status = 'disconnected') = (disconnected_at is not null))
);
create table private.integration_credentials (
  connection_id uuid primary key,
  user_id uuid not null,
  envelope jsonb not null check (jsonb_typeof(envelope) = 'object'),
  expires_at timestamptz,
  generation bigint not null check (generation > 0),
  updated_at timestamptz not null default now(),
  foreign key (connection_id, user_id) references public.integration_connections(id, user_id) on delete cascade
);

create function private.valid_integration_metric(provider text, metric text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(metric = case provider
    when 'wakatime' then 'coding.seconds' when 'github' then 'github.contributions'
    when 'strava' then 'strava.workouts' when 'fitbit' then 'fitbit.steps'
    when 'anki' then 'anki.reviews' when 'duolingo' then 'duolingo.lessons'
    when 'leetcode' then 'leetcode.problems' end, false);
$$;
revoke all on function private.valid_integration_metric(text, text) from public, anon, authenticated, service_role;

create table public.integration_mappings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  connection_id uuid not null,
  provider text not null,
  habit_id uuid not null,
  metric text not null check (private.valid_integration_metric(provider, metric)),
  threshold numeric not null check (threshold > 0 and threshold < 'Infinity'::numeric),
  effective_from date not null check (isfinite(effective_from)),
  effective_until date check (isfinite(effective_until)),
  foreign key (connection_id, user_id, provider) references public.integration_connections(id, user_id, provider) on delete cascade,
  foreign key (habit_id, user_id) references public.habits(id, user_id) on delete cascade,
  check (effective_until is null or effective_until > effective_from),
  -- One source at a time until multi-source overlap semantics have been approved.
  exclude using gist (habit_id extensions.gist_uuid_ops with =,
    daterange(effective_from, effective_until, '[)') with &&)
);
create table public.integration_daily_totals (
  connection_id uuid not null,
  user_id uuid not null,
  provider text not null,
  metric text not null check (private.valid_integration_metric(provider, metric)),
  local_date date not null check (isfinite(local_date)),
  timezone text not null check (private.is_timezone(timezone)),
  value numeric not null check (value >= 0 and value < 'Infinity'::numeric),
  observed_at timestamptz not null check (isfinite(observed_at)),
  source_kind text not null default 'daily-total' check (source_kind = 'daily-total'),
  primary key (connection_id, metric, local_date, timezone),
  foreign key (connection_id, user_id, provider) references public.integration_connections(id, user_id, provider) on delete cascade
);
create table public.integration_sync_runs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null,
  user_id uuid not null,
  requested_date date not null check (isfinite(requested_date)),
  timezone text not null check (private.is_timezone(timezone)),
  state text not null check (state in ('queued','running','succeeded','failed','cancelled')),
  error_code text check (error_code in ('reauthorize','rate-limited','unavailable','invalid-data','unsupported')),
  started_at timestamptz,
  finished_at timestamptz,
  foreign key (connection_id, user_id) references public.integration_connections(id, user_id) on delete cascade,
  check (finished_at is null or (started_at is not null and finished_at >= started_at)),
  check (error_code is null or state = 'failed')
);
create table private.integration_jobs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null,
  user_id uuid not null,
  generation bigint not null check (generation > 0),
  local_date date not null check (isfinite(local_date)),
  timezone text not null check (private.is_timezone(timezone)),
  available_at timestamptz not null default now(),
  lease_until timestamptz,
  lease_token uuid,
  attempts integer not null default 0 check (attempts between 0 and 5),
  foreign key (connection_id, user_id) references public.integration_connections(id, user_id) on delete cascade,
  unique (connection_id, generation, local_date, timezone),
  check ((lease_until is null) = (lease_token is null))
);
create index integration_jobs_due on private.integration_jobs(available_at);
create index integration_jobs_owner on private.integration_jobs(user_id, connection_id);
create index integration_credentials_owner on private.integration_credentials(user_id);
create index integration_connections_owner on public.integration_connections(user_id);
create index integration_mappings_owner on public.integration_mappings(user_id, connection_id);
create index integration_totals_owner_date on public.integration_daily_totals(user_id, local_date);
create index integration_runs_owner on public.integration_sync_runs(user_id, started_at desc);
create index integration_runs_connection_date on public.integration_sync_runs(connection_id, requested_date);

do $$ declare relation text; begin
  foreach relation in array array['integration_connections','integration_mappings','integration_daily_totals','integration_sync_runs'] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', relation);
    execute format('grant select on public.%I to authenticated', relation);
    execute format('create policy own_read on public.%I for select to authenticated using
      (user_id = (select private.current_profile_id()))', relation);
  end loop;
  foreach relation in array array['integration_credentials','integration_jobs'] loop
    execute format('alter table private.%I enable row level security', relation);
    execute format('revoke all on private.%I from public, anon, authenticated, service_role', relation);
  end loop;
end $$;
-- No credentials, OAuth state, grants to workers, scheduler or write RPCs created.
