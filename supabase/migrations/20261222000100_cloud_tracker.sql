-- Separate account document for the first multi-device tracker slice.
-- Existing normalized cloud tables/trust remain untouched and deny-by-default.
-- An operator must separately enable LOGIN and set a private password on this role.
create role habiting_runtime nologin nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls;
create schema habiting_sync;
revoke all on schema habiting_sync from public, anon, authenticated, service_role;
grant usage on schema habiting_sync to habiting_runtime;

create table habiting_sync.accounts (
  id uuid primary key default gen_random_uuid(),
  issuer text not null check (issuer = 'https://accounts.google.com'),
  subject text not null check (length(subject) between 1 and 2048),
  state jsonb check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 4000000),
  revision integer not null default 0 check (revision >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (issuer, subject)
);
alter table habiting_sync.accounts enable row level security;
alter table habiting_sync.accounts force row level security;
revoke all on habiting_sync.accounts from public, anon, authenticated, service_role;
grant select on habiting_sync.accounts to habiting_runtime;
grant insert (issuer, subject) on habiting_sync.accounts to habiting_runtime;
grant update (state, revision, updated_at) on habiting_sync.accounts to habiting_runtime;
create policy own_account on habiting_sync.accounts to habiting_runtime
using (issuer = nullif(current_setting('habiting.issuer', true), '') and subject = nullif(current_setting('habiting.subject', true), ''))
with check (issuer = nullif(current_setting('habiting.issuer', true), '') and subject = nullif(current_setting('habiting.subject', true), ''));

create table habiting_sync.receipts (
  account_id uuid not null references habiting_sync.accounts(id) on delete cascade,
  request_id uuid not null,
  fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  primary key (account_id, request_id)
);
alter table habiting_sync.receipts enable row level security;
alter table habiting_sync.receipts force row level security;
revoke all on habiting_sync.receipts from public, anon, authenticated, service_role;
grant select on habiting_sync.receipts to habiting_runtime;
grant insert (account_id, request_id, fingerprint) on habiting_sync.receipts to habiting_runtime;
create policy own_receipts on habiting_sync.receipts to habiting_runtime
using (exists (select 1 from habiting_sync.accounts where id = account_id))
with check (exists (select 1 from habiting_sync.accounts where id = account_id));
