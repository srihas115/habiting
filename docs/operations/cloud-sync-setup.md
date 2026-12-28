# Google-account cloud tracker setup

The owner requested web/phone cloud sync, a visible sign-out button and account-locked habits on 2026-12-22. Code was prepared on `feat/cloud-sync` and is now merged into dev through [PR #6](https://github.com/srihas115/habiting/pull/6), with its Preview READY/protected. Hosted cloud activation remains pending. [ROADMAP](../../ROADMAP.md) owns status. This scope uses mobile web, not a native app or offline mutation queue.

## Reviewed target and pending approval

Read-only browser inspection on 2026-12-22 identified the existing Free-plan [habiting-staging project](https://supabase.com/dashboard/project/bnyycjseuckmczeepyus/database/tables), reference `bnyycjseuckmczeepyus`, in `srihas115's Org`. Its public schema has zero tables, its schema selector has no `habiting_sync`, and its migration page has no recorded migrations. No remote SQL, credentials or habit records were changed or retrieved.

The concrete activation proposal is to apply only [20261222000100_cloud_tracker.sql](../../supabase/migrations/20261222000100_cloud_tracker.sql), provision its restricted application login, save that login's connection URI as a Vercel Secret, and rebuild the protected dev Preview with that database secret after its separately approved code merge. This creates two RLS-protected tables in `habiting_sync` and a role initially unable to log in. It does not require the three earlier normalized-storage migrations; those remain unapplied remotely. Do not run a blanket `db push`, which would also apply that unrelated pending scope. A later normalization project must deliberately reconcile migration history.

Remote schema/credential changes are separately gated by [shared project guidance](../../CLAUDE.md) and the [existing operator procedure](database.md). Obtain approval for this exact target and migration before executing it. No paid service, Production release, new OAuth scope, Supabase Auth activation or public Data API schema is part of this proposal.

## Application behavior

`/habits` requires the Auth.js Google session; `/api/tracker` verifies the Auth.js cookie on every read/write and derives Google's opaque subject on the server. The subject is mapped to an independent account UUID. Email strings and request-supplied owner IDs never select an account. The server connects as `habiting_runtime`, a non-owner, non-superuser, non-BYPASSRLS role. Each transaction sets its verified issuer/subject with transaction-local settings; RLS uses that identity and resets between pooled transactions. No custom token issuance, service-role bypass or browser database key is used.

The first sync slice stores the existing validated tracker document per account, preserving its dates, timezone and dated settings. A row lock serializes commands; server time determines the day. Counter increments are bounded, checkbox writes check their expected version, and persistent request receipts prevent duplicate retries. Backup replacement checks the document revision so it cannot silently erase another device's intervening work.

The client keeps cloud records in memory, refreshes on focus/reconnect and every 15 seconds while visible, and does not queue offline writes. An uncertain response blocks further edits until the same request ID is retried. Sign-out is visible in the tracker header and account page, immediately locks the displayed tracker, invokes Auth.js sign-out, verifies an empty session, clears cloud state and tells other tabs to lock. Direct visits and API writes are denied without a session. Another Google account has a separate account UUID and document.

## Private connection setup after approval

**TLS prerequisite (fixed 2026-12-22 on `fix/supabase-tls-ca`).** Supabase database and pooler certificates chain to the private _Supabase Root 2021 CA_, which Node does not trust by default. A read-only handshake against the us-east-1 pooler with the real `pg` driver failed with `SELF_SIGNED_CERT_IN_CHAIN` under the original settings, so every cloud request would have failed. The app now pins that public root for `*.supabase.com`/`*.supabase.co` hosts (`src/server/cloud/tls.ts`) and keeps certificate and hostname verification on. Its SHA-256 `80:70:25:AD:…:E6:CA:FA` matched both Supabase's official `prod-ca-2021.crt` download and the root the pooler presented. With the pin, the same driver negotiated TLS and reached Supabase's login check, which rejected a deliberately fake tenant. Other hosts still use Node's public CAs. The pin expires on 2031-04-26; replace it if Supabase rotates its root.

**Google prerequisite.** As of 2026-12-22, Google rejects `https://habiting-git-dev-srihas115-projects.vercel.app/api/auth/callback/google` (`redirect_uri_mismatch`). Add that origin and redirect URI to the OAuth client before testing on dev.

**Pre-check before applying.** In the SQL Editor, this must return `0 | 0`; otherwise stop and review drift:

```sql
select (select count(*) from pg_roles where rolname = 'habiting_runtime') as roles,
       (select count(*) from pg_namespace where nspname = 'habiting_sync') as schemas;
```

**Password.** Generate it with `openssl rand -hex 32`. Hex output needs no percent-encoding in the URI. If `psql` is unavailable, `ALTER ROLE habiting_runtime LOGIN PASSWORD '…';` in an unsaved SQL Editor tab is acceptable for this staging role; do not save that snippet.

1. Confirm the project reference above and review the complete migration. Check that neither the role nor schema already exists; stop on drift instead of rerunning creation statements. An authorized SQL Editor operator can apply the one file inside `BEGIN; … COMMIT;`. Never include the disposable test bootstrap or test fixtures. Record the actual applied file/commit, date and verification; manual SQL does not automatically record CLI migration history.
2. Enable login for `habiting_runtime` and set a strong unique password privately. Prefer the operator's already authenticated `psql` session with `ALTER ROLE habiting_runtime LOGIN;` followed by `\password habiting_runtime`, which prompts without putting the password in SQL text/history. If using browser credential controls, the owner enters/submits the credential. Never paste it into chat or a tracked file; do not use the project administrator's password as the application login.
3. Copy the project's connection host/port from **Connect**. For the shared transaction pooler, use username `habiting_runtime.bnyycjseuckmczeepyus` and this role's password, percent-encoded as URI components. A direct connection uses username `habiting_runtime`. Store the resulting `postgresql://…` URI under `HABITING_DATABASE_URL`, as a Secret scoped only to the protected `dev` Preview initially. The driver verifies TLS certificates; configuration rejects admin/service-role usernames and insecure TLS overrides. Do not publish the URI or copy it into local or Production environments.
4. Rebuild the protected dev Preview after the new database secret is configured. The owner separately approved merging the code into dev; this does not authorize database changes or a main/Production release. Existing dev-scoped Google variables and canonical callback origin are already configured. Use `https://habiting-git-dev-srihas115-projects.vercel.app`; another origin has separate browser records and needs its own Google callback registration. Keep Preview access protection unchanged.
5. Inspect the exact branch, commit, Preview target, READY state and alias, then perform the live acceptance below. Record failures honestly; never substitute a successful build for database connectivity or live sync.

## Bring existing history across

Open the exact site origin where the old browser-local tracker was used, or first download a backup from its retained older deployment. After signing in on the configured cloud app, an empty cloud account can explicitly **Import browser history to my account**. The import panel identifies the signed-in email and reports habit/record counts and timezone. The browser archive is marked for that account before upload and retained intact under `habiting.local-tracker.v1`; another account cannot import an archive already claimed by the first. Unclaimed older guest archives have no historical owner identity, so the account selection must be reviewed when importing.

A validated JSON file can instead be restored with a preview and explicit **Replace cloud history** confirmation. Existing cloud data is not silently merged or replaced. Dates, targets and timezone snapshots are preserved. The old local archive and downloaded backups remain unencrypted files on the device; application sign-out protects the new app/cloud access, not old retained deployments or direct filesystem/browser-storage access. Corrupt archives are retained and never automatically uploaded or reset.

## Verification and limits

Local evidence: 101 unit tests; 609 existing SQL assertions plus 7 new integration tests against an actual disposable PostgreSQL database; 48 passing browser tests, with one unconfigured-auth case skipped because the browser server deliberately uses synthetic configured auth. Formatting, lint, TypeScript and production build pass. Browser tests use Auth.js-generated synthetic sessions and a mocked cloud transport; they prove rendering, retry controls, phone/desktop context behavior and actual Auth.js cookie clearing, not a hosted database connection. Real PostgreSQL tests separately prove RLS/grants, account separation, concurrent increments, duplicate-request handling, stale checkbox/import rejection, pooled-context reset and privileged-login rejection. Real auth secrets are absent from browser JavaScript assets.

Live acceptance remains pending: same Google account on two devices, update visibility after focus/refresh, persisted history after reopening, a different account's empty/separate tracker, sign-out/back/direct-route/API denial, existing-history import, and failed-connection recovery on the configured Preview. The owner reported Google sign-in working before this cloud change; the agent has not performed a live Google round trip.

Limits: one document per account (200 habits, 20,000 progress records, 2 MB JSON); no native app, offline writes, push/Realtime stream, database-backed session revocation, normalized cloud profile/quit/integration commands, account deletion or receipt-retention job. Receipts are retained to preserve retry deduplication. Hosted backup/restore and retention/deletion need review before a wider alpha/public release. Keep this protected development Preview separate from Production.

## Dev merge without activating cloud storage

When `HABITING_DATABASE_URL` is absent, authenticated `GET /api/tracker` returns only a stable opaque namespace derived from the verified Google issuer/subject and the server time. The client stores validated records under `habiting.account-local.v1.<namespace>`; every local save first rechecks the session, then rereads/writes under the account's Web Lock. Another Google account has a different namespace. Signing out clears the in-memory view and locks other tabs; these local records remain unencrypted on the device. POST cloud writes remain unavailable. A configured but failing database never silently falls back to a local store.

This mode keeps dev usable without a remote migration or new credential. Its status clearly says **Saved in this browser · Cloud sync is not connected**. Old guest records require explicit import and remain intact. Once cloud storage is configured, the same account's local cache is offered for explicit import into an empty cloud document; no automatic upload/overwrite occurs. Session checks require a connection, so this is not an offline write queue.

## Tracker encryption rollout

Activation requires a coordinated maintenance window. Do not enable a preview against a production database while production still runs older code. A configured server converts plaintext on first access, even for a GET. With both variables absent, legacy plaintext operation continues. Partial configuration fails closed. Encrypted accounts require the original key.

1. Rehearse on a disposable copy with synthetic accounts. Inventory every deployment and client backend connected to the target database. Stop traffic and take a protected, restore-tested backup. Old backups and PostgreSQL history may retain plaintext.
2. Generate 32 random bytes with a cryptographic generator and store the standard base64 encoding as HABITING_DATA_KEY in a server secret manager. Keep a separate protected recovery copy. Set HABITING_DATA_ENCRYPTION to v1. Never use NEXT_PUBLIC_, commit the key, reuse the auth secret or expose production secrets to untrusted previews. Separate databases should have separate keys.
3. With traffic stopped, stage compatible builds and identical key settings for all servers sharing this database. On a trusted maintenance machine only, supply the same two variables plus HABITING_MIGRATION_URL (direct PostgreSQL URL without query options, with ALTER and BYPASSRLS privileges). Run `node scripts/encrypt-tracker.mjs --apply` with the pinned Node version. Never give the web runtime this administrative URL.
4. The script takes an exclusive table lock, verifies existing envelopes, converts remaining rows in one transaction and adds a constraint rejecting legacy writes. It preserves revisions. Rerunning with the same key verifies all records and should report zero conversions. Check that result and test authenticated read/write with a synthetic account before resuming traffic. Remove migration credentials from the maintenance environment.
5. If verification fails, keep traffic paused. Check key configuration and database state before retrying. Use a compatible build with the original key for rollback. Restoring a pre-conversion backup discards subsequent changes. Never replace the key in place. Key rotation requires a separate re-encryption procedure.
