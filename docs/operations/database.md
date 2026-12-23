# Database migrations and local verification

The owner authorized version-controlled tables/RLS and tests on 2026-12-19. No remote migrations, OAuth grants, credentials or paid services were changed. Staging's read-only MCP previously returned `connection_ok = 1` and no public tables. That verifies connectivity only.

## Scope

Apply the files in `supabase/migrations` in filename order:

| Migration                          | Contents                                                                                                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261219000100_core.sql`          | Profiles, preferences, zone audit, habits, dated settings, progress, mutation receipts and feedback; identity/authorization helpers                              |
| `20261219000200_quit.sql`          | Quit trackers, mode history, events, check-in projections and achievements                                                                                       |
| `20261219000300_integrations.sql`  | Connections, mappings, daily summaries, safe run statuses, private ciphertext envelopes and queue storage                                                        |
| `20261222000100_cloud_tracker.sql` | Separate Google-account tracker document/receipt schema, forced RLS and restricted initially non-login runtime role; locally verified, remote activation pending |

The original three migrations define 17 public tables and three private tables (including `private.auth_trust`) and enable RLS on all 20. The fourth adds two forced-RLS tables in the separate `habiting_sync` schema for the first cloud tracker; it does not depend on or activate the earlier normalized schema. Do not apply all pending files remotely merely to enable this slice. Follow the [specific cloud review/setup](cloud-sync-setup.md) after approval. Constraints cover same-owner parent references, nonoverlapping date intervals, target/type snapshots, bounded integer progress, valid time zones, unique requests/check-ins/milestones/source keys, finite integration values and provider/metric compatibility. Existing packaged PostgreSQL `btree_gist` support is enabled in the `extensions` schema for exclusion constraints; no software package is downloaded. If an existing project has that extension in a different schema, stop and review compatibility rather than moving it silently.

The migrations contain no seed data, real identity, token, encryption key, worker identity or provider activation. No auth SDK, database client, application write commands, sync repository implementation, scheduler, OAuth state, webhook, public storage bucket, billing or sharing is added.

## Authorization contract

Profiles map unique issuer + opaque subject to an independent UUID. The profile policy directly checks the JWT identity; other policies use an invoker-rights helper that reads that RLS-filtered profile. This avoids recursive policies and UUID casts on provider subjects.

`private.auth_trust` is **empty by default**, so all ordinary application access fails closed even if a JWT matches a profile. The narrowly granted definer helper has an empty search path and checks issuer, audience (string or array), numeric future expiry, authenticated role and provider-controlled required claims. The gateway must still validate the token's signature, trusted provider/project and intended audience. SQL tests inject synthetic claim JSON; they do not validate JWT signatures or prove the real login flow.

After the managed-auth proof, a separate reviewed migration must configure the exact trusted issuer/audience and the proven completed-login claim predicate. `required_claims` uses JSON containment; it must distinguish completed login from every incomplete, recovery and alternative-session path. User-editable `user_metadata` is prohibited. Neither `aal2` nor a test claim is assumed equivalent to the requested password + email-code sequence. Do not populate this table merely to make reads work, or let clients or normal requests configure trust.

Authenticated users have only owner-scoped SELECT, plus column-limited updates to profile `display_name`/`theme` and preference `confetti`/`sound`/`haptics`. Updates also have WITH CHECK ownership policies. Clients have no INSERT/DELETE grants and no raw progress, identity, zone-audit, receipt, feedback, streak or integration writes. Anonymous and service roles receive no application-table grants. Private tables have no client policies or table grants. The private schema is not a Data API schema; authenticated has schema USAGE solely to execute explicitly granted policy helpers, which does not grant table access. There are no exposed write RPCs or aggregate views.

Trusted profile provisioning, next-day settings/archive operations, timezone auditing, atomic counter deltas, checkbox versions, receipt payload conflicts/retention, quit corrections, sanitized feedback/attachments and generation/lease-checked sync commits remain follow-up commands. They must enforce identity/ownership, history immutability, server-derived dates, idempotency and concurrency without normal-request service-role bypass. Storage constraints alone do not implement these workflows. Do not enable application writes before those commands and tests exist.

This follows Supabase's separation of [table grants and RLS policies](https://supabase.com/docs/guides/database/postgres/row-level-security) and [restricted function execution](https://supabase.com/docs/guides/database/functions).

## Run the database suite

Use **already installed** PostgreSQL 17+ tools (`pg_config`, `initdb`, `pg_ctl`, `psql`) with packaged `btree_gist`, plus the repo's Node runtime:

```sh
npm run test:db
```

The runner takes no target URL or password and ignores ambient `PG*` settings. It initializes an OS-private temporary cluster, listens only on a Unix socket, creates non-login test roles that mirror Supabase's roles, applies all migrations to the empty database, runs rolled-back synthetic fixtures and removes the cluster. It does not touch an existing local or remote database. `bootstrap.sql` only supplies the roles and `auth.jwt()` claim-reading stand-in that Supabase already provides. **Never apply files in `supabase/tests` to staging.** This is a plain SQL assertion suite, not pgTAP or `supabase test db`.

Tests cover both owners across every public table, anonymous/incomplete/expired/wrong-environment access, private-table denial, permitted profile/preference changes, protected identity/state writes, same-owner FKs checked independently of grants, interval overlap, snapshots/bounds, archive gaps, unique retry/check-in/source keys, reset-preserved milestones and account-deletion cascades. They also reproduce automatic table grants to verify the migrations revoke them. CI invokes the same script using its installed PostgreSQL tools; no database packages are installed by that step.

Current execution limit: the installed local PostgreSQL 18.4 could not initialize in this sandbox (`shmget: Operation not permitted`), including with mmap settings. No SQL ran in that initial local attempt. [Hosted CI](https://github.com/srihas115/habiting/actions/runs/50651294765) on `99e2bff` subsequently applied all three migrations to a disposable database and passed 609 assertions. `npm run check` also stopped at missing Prettier because this checkout has no installed app dependencies; no installation was attempted. Runner JavaScript syntax and Git whitespace checks pass. Run this suite in an environment that already permits PostgreSQL shared memory before applying to staging; no additional software, credentials or remote access is required. A local SQL pass will still not constitute provider/PostgREST/live-RLS or worker-concurrency evidence.

## Apply to staging later (operator action)

Do not change the read-only MCP connection or its OAuth grants. First obtain a passing disposable-database suite (the recorded hosted CI run qualifies) and review the migrations. Confirm the target is the owner's existing empty **staging** project, never production, and that the operator already has migration rights. If the needed tools or existing operator authorization are missing, stop and report that; do not install software, create credentials or broaden grants as a workaround.

With an **already installed, already authenticated Supabase CLI**, run from the repository root:

```sh
supabase link --project-ref <confirmed-staging-project-ref>
supabase migration list --linked
supabase db push --linked --dry-run
# Review: only the three migrations listed above should be pending.
supabase db push --linked
supabase migration list --linked
```

These are instructions, not commands executed in this change. Linking uses the operator's existing authentication; if it asks for missing credentials, stop. No CLI was installed here. The push records applied versions in Supabase's migration history. Do not use `--include-seed`, reset the remote database, repair migration history to hide errors, or push configuration/OAuth changes. See the [official migration workflow](https://supabase.com/docs/guides/deployment/database-migrations) and [db push flags](https://supabase.com/docs/reference/cli/supabase-db-push).

If the CLI is unavailable, an already authorized staging Dashboard operator can instead run the three migration file contents, in order, inside one `BEGIN; … COMMIT;` SQL Editor transaction. Do not include bootstrap/tests. This option does **not** record CLI migration history automatically; record the applied filenames/commit and reconcile history deliberately before any later CLI push. Do not rerun already-created tables blindly. Neither application secrets nor application records are needed.

After applying, verify metadata only:

```sql
SELECT 1 AS connection_ok;
SELECT n.nspname AS schema_name, c.relname AS table_name,
       c.relrowsecurity AS rls_enabled
FROM pg_catalog.pg_class c
JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname IN ('public', 'private') AND c.relkind IN ('r', 'p')
ORDER BY n.nspname, c.relname;
```

Expect all 20 application tables to have RLS enabled. Access remains denied until the separate authentication proof/trust migration. Do not retrieve records or secrets to verify the schema. Remote application, real provider tokens and API isolation are still unverified.

## Failure and rollback

Each local migration is applied transactionally; the SQL Editor alternative explicitly wraps all three. Stop on a failure and inspect schema/migration metadata before retrying. These initial migrations intentionally fail on duplicate tables rather than concealing schema drift. There is no destructive down/reset script. For a committed staging migration, use a separately reviewed forward correction; dropping these tables would destroy tracking/history and is outside this change.

## Current local cloud verification and target (2026-12-22)

The disposable runner now passes locally outside the process sandbox: four migrations, 609 existing SQL assertions and 7 new driver-level integration tests against actual PostgreSQL. `tests/vitest.db.config.ts` selects only `*.dbtest.ts`; its socket is provided by the runner and validated before connecting. Login is enabled for the runtime role only inside this disposable cluster. No hosted database is part of these tests.

Read-only Chrome inspection found Free-plan `habiting-staging`, project `bnyycjseuckmczeepyus`, with zero public tables, no `habiting_sync` schema and no recorded migrations. The prepared cloud activation applies only `20261222000100_cloud_tracker.sql`, creates its restricted credential separately and connects the protected feature Preview. Remote SQL/credentials remain pending approval. Earlier normalized storage/trust/operator instructions above remain a separate scope and must not be bundled into this activation. Manual SQL application must be recorded explicitly; reconcile history before any later blanket CLI migration push.
