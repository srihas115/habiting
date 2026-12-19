-- DESIGN REFERENCE ONLY. Do not apply to the current empty backend.
-- Prerequisites: reviewed profiles/habits migrations; profiles(auth_issuer,auth_subject)
-- mapped to validated JWT claims with own-profile RLS; habits unique(id,user_id).
-- Convert to a versioned Supabase migration after the auth proof and run two-user SQL tests.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('github','wakatime','strava','fitbit','anki','duolingo','leetcode')),
  external_account_id text not null,
  status text not null check (status in ('connected','reauthorize','disconnected')),
  generation bigint not null default 1 check (generation > 0),
  timezone text not null,
  scopes text[] not null default '{}',
  connected_at timestamptz not null default now(),
  disconnected_at timestamptz,
  last_successful_sync_at timestamptz,
  unique(id,user_id), unique(user_id,provider,external_account_id)
);

-- Ciphertext only, never included in any browser-readable relation or view.
-- Encryption master keys live in a server secret manager outside this database.
create table private.integration_credentials (
  connection_id uuid primary key,
  user_id uuid not null,
  envelope jsonb not null,
  expires_at timestamptz,
  generation bigint not null,
  updated_at timestamptz not null default now(),
  foreign key(connection_id,user_id) references public.integration_connections(id,user_id) on delete cascade
);

create table public.integration_mappings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  connection_id uuid not null,
  habit_id uuid not null,
  metric text not null,
  threshold numeric not null check (threshold > 0 and threshold <> 'NaN'::numeric and threshold <> 'Infinity'::numeric),
  effective_from date not null,
  effective_until date,
  foreign key(connection_id,user_id) references public.integration_connections(id,user_id) on delete cascade,
  foreign key(habit_id,user_id) references public.habits(id,user_id) on delete cascade,
  check (effective_until is null or effective_until > effective_from)
  -- Add a daterange exclusion constraint for non-overlapping mapping versions per habit
  -- in the executable migration (requires reviewed btree_gist extension availability).
);

create table public.integration_daily_totals (
  connection_id uuid not null,
  user_id uuid not null,
  metric text not null,
  local_date date not null,
  timezone text not null,
  value numeric not null check (value >= 0 and value <> 'NaN'::numeric and value <> 'Infinity'::numeric),
  observed_at timestamptz not null,
  source_kind text not null default 'daily-total' check (source_kind = 'daily-total'),
  primary key(connection_id,metric,local_date,timezone),
  foreign key(connection_id,user_id) references public.integration_connections(id,user_id) on delete cascade
);

create table public.integration_sync_runs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null,
  user_id uuid not null,
  requested_date date not null,
  timezone text not null,
  state text not null check (state in ('queued','running','succeeded','failed','cancelled')),
  error_code text check (error_code in ('reauthorize','rate-limited','unavailable','invalid-data','unsupported')),
  started_at timestamptz,
  finished_at timestamptz,
  foreign key(connection_id,user_id) references public.integration_connections(id,user_id) on delete cascade
);

-- Durable queue, leases, dedupe keys and OAuth states are not browser writable.
create table private.integration_jobs (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null,
  user_id uuid not null,
  generation bigint not null,
  local_date date not null,
  timezone text not null,
  available_at timestamptz not null default now(),
  lease_until timestamptz,
  lease_token uuid,
  attempts integer not null default 0 check (attempts between 0 and 5),
  foreign key(connection_id,user_id) references public.integration_connections(id,user_id) on delete cascade,
  unique(connection_id,generation,local_date,timezone)
);
create index integration_jobs_due on private.integration_jobs(available_at);
create index integration_totals_owner_date on public.integration_daily_totals(user_id,local_date);
create index integration_runs_owner on public.integration_sync_runs(user_id,started_at desc);

-- Apply RLS even to private tables. Workers use narrowly scoped server-only functions;
-- authenticated clients have read-only ownership policies, and zero credential/queue access.
do $$ declare relation text; begin
  foreach relation in array array['integration_connections','integration_mappings','integration_daily_totals','integration_sync_runs'] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated', relation);
    execute format('grant select on public.%I to authenticated', relation);
    execute format($policy$
      create policy own_integration_read on public.%I for select to authenticated
      using (user_id = (select id from public.profiles
        where auth_issuer = (select auth.jwt()->>'iss')
          and auth_subject = (select auth.jwt()->>'sub')))
    $policy$, relation);
  end loop;
end $$;
alter table private.integration_credentials enable row level security;
alter table private.integration_jobs enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
-- No INSERT/UPDATE/DELETE policies or grants for authenticated: writes must use reviewed
-- ownership/assurance-validating server commands, not client-supplied user IDs.
-- This reference intentionally supplies no production worker grants or write RPCs.
