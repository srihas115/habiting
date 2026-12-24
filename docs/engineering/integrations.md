# Third-party habit integrations

Canonical integration guide; progress is tracked in [ROADMAP.md](../../ROADMAP.md), Phase 3. Owner-requested scope added 2026-12-19. This extends the roadmap; it does not approve paid services, public rollout, or unrelated phases.

## Implemented now versus activation prerequisites

Implemented: `/settings/integrations` catalog, seven provider capability/availability records, normalized daily totals and criteria, deterministic replacement/deduplication, conservative manual/import overlap handling, server-only WakaTime summary adapter, bounded request timeout, safe error classification, retry-delay policy, adapter rollout gate, credential-encryption helper, and sync orchestration with a transactional repository contract. These work under automated tests using synthetic provider responses; no real account was queried.

MVP-22 now adds a separate managed email/password + email-code session slice; live proof is pending and this does not activate providers. Not implemented or enabled: cloud habit storage, OAuth connection/callback/refresh/revocation routes, a durable repository implementation, remotely applied migrations/RLS, scheduler, webhook endpoints, personal connection management, Sync Now, or writeback into habits. The earlier standalone `/habits` tracker saves only browser-local manual progress. The new locally verified Google-account cloud slice can store that manual tracker document through a restricted server-only PostgreSQL connection once activated; it does not connect providers or implement integration writeback. See [cloud setup](../operations/cloud-sync-setup.md). The storage design is now implemented as the third [versioned migration](../../supabase/migrations/20261219000300_integrations.sql). It is not deployed; local SQL execution is blocked by sandbox shared-memory permissions. [Database guide](../operations/database.md) records tests, grants and the staging procedure. Tests of a mock repository do not establish PostgreSQL transaction/authorization correctness. No server routes accept tokens or connection writes in this preview, and all adapters default off. The settings catalog is public preview content, never personal account data. Protect the route before adding personal state.

The next useful vertical slice requires the auth proof and core habit persistence: connect WakaTime with OAuth, map its seconds to an existing/new habit, schedule one job, commit its snapshot/progress transaction, show real status and last success, then disconnect/delete. GitHub, Strava and Fitbit follow as separate validated slices.

## Boundaries

`src/integrations/` owns public-safe provider metadata and pure normalized evidence/criteria functions. `src/server/integrations/` owns credentials, requests and sync services, with Next.js `server-only` boundaries. A provider implements `ProviderAdapter` and declares supported metrics. Core scoring never imports an external SDK or provider response shape.

Flow: authenticated settings command → ownership/CSRF validation → consented connection/mapping → durable queue → leased worker → provider adapter → validated minimal snapshot → transactional upsert and habit projection → status refresh. Background workers and manual Sync Now enqueue the same operation; a browser never calls providers directly. Supabase/PostgreSQL is the eventual durable authority, not a process-local map.

No broad “fetch any URL” proxy. Fixed HTTPS provider hosts/paths, no cross-origin credential-bearing redirects, explicit timeouts and non-shared caching. Tokens never go in query strings, browser bundles, client state, telemetry or provider error messages.

## OAuth and connections

Use a maintained OAuth client/library per provider before implementing callbacks. Register separate development/staging/production apps and exact callback URIs. Prefer authorization-code flow, PKCE where supported, and mandatory short-lived one-time state bound to the signed-in user, provider and intended operation. Validate returned scopes and the provider's stable account ID; a username is not ownership proof. Reject callback replay and account-switch confusion. Connection consent does not grant app login, and app Google login does not grant Fitbit/Strava access.

Save encrypted access/refresh tokens only in private credentials storage; record scopes and expirations separately. Refresh under a per-connection lock, atomically rotating both tokens and connection generation as needed. A 401/403 marks reauthorization required, preserves last success and all prior activity, and stops automatic retry until resolved.

Disconnect first atomically disables the connection, increments generation and cancels jobs. Attempt official revocation with bounded retries using an encrypted revocation outbox; failures must not resume local sync. Delete credentials and remove grants. The explicit “delete imported data” operation removes related snapshots/mappings/cache/run records and reprojects only the imported contribution. Keep manually logged progress. Confirm whether earned history is removed and show the consequence before deletion. Account deletion includes external revocation and retention/backup policy. Workers recheck connection status, owner, generation and lease at commit, so a request that completes after disconnect cannot resurrect data.

## Criteria, provenance and dates

Canonical metrics: `coding.seconds`, `github.contributions`, `leetcode.problems`, `fitbit.steps`, `strava.workouts`, `anki.reviews`, `duolingo.lessons`; only WakaTime's coding metric has an adapter now. Validate positive criteria and metric/provider compatibility. Defaults are 3600 seconds, 1 contribution/problem/workout/lesson, 8000 steps, 20 reviews. Let users map a provider to an existing daily habit or create one through the existing validated habit creation service (once implemented), never provider-specific duplicate habit logic.

Save UTC observed/event timestamps AND immutable local date, IANA zone, scope and connection identity. WakaTime is queried with explicit date and zone and its response must match both. Missing/empty/wrong-day/wrong-zone responses are invalid, not zeros. A successful explicit zero is legitimate observed data. The current date is provisional until ended and reconciled; source retention/lag affects completeness. Preserve historical zone versions and do not re-bucket prior rows during travel.

GitHub profile contributions use UTC, as documented by [GitHub](https://docs.github.com/en/account-and-profile/concepts/contributions-on-your-profile). A contribution calendar cell cannot simply be renamed a user's local date. Before implementing a local daily criterion, use sufficiently complete timestamped contributions of explicitly defined types, or clearly offer a provider-day statistic separately. Commits, contribution counts and public event counts are different metrics. Never present a limited events feed as a complete contribution history. Private-repository details require additional consent and should not be stored.

A daily summary is a replacement snapshot keyed by connection+metric+date+zone, not an additive activity event. Keep the latest trusted observation; retries cannot add credit twice. Source event adapters instead dedupe on connection+external event ID and upsert revisions/tombstones. Reconcile edited/deleted provider activity explicitly. Provider failures never write zeros, remove successful snapshots or reset streaks.

Preserve manual counts separately from imported evidence. Initial overlap policy is `max(manual, imported)`, capped at target, so someone cannot double count a task they logged manually and later imported. This policy is documented, not hidden summation. Domain counters remain integer; choose canonical seconds for time-based targets to preserve subminute credit, or disclose conversion/rounding when mapping to an existing minute counter. Store raw source value for accurate analytics. Version mapping thresholds and effective dates; edits do not rewrite previous percentages. Support more than one source only after explicit overlap semantics are defined.

Display external streaks as “Reported by [provider]” with timestamp/zone/meaning. habiting's own streak is derived from dated habit evidence. Never overwrite or claim to verify provider streaks; absence of provider data is unknown. Import correction is a successful source update, not an API outage.

## Storage and authorization design

See [versioned storage migration](../../supabase/migrations/20261219000300_integrations.sql). The obsolete design SQL pointer has been removed; migrations are the only executable schema source. The first migration supplies profiles/owned habits with composite uniqueness; real login trust remains unconfigured and denies access. Storage entities:

| Entity                                  | Role                                                                                      |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| integration_connections                 | owner, provider, external account, consent scopes, status, generation, zone, last success |
| private.integration_credentials         | encrypted envelope, token expiry, refresh metadata; no browser grants                     |
| integration_mappings                    | owned connection + habit, metric/threshold and nonoverlapping effective-date versions     |
| integration_daily_totals                | minimal numeric summaries with date/zone/provenance and unique source key                 |
| integration_sync_runs                   | sanitized status/error-code history, requested date and duration                          |
| private.integration_jobs                | durable due time, attempts, lease token, generation and dedupe key                        |
| private.oauth_states / webhook_receipts | expiring single-use state and delivery deduplication, added with those workflows          |
| external_streak_reports                 | future provider-reported streak values, meaning and provenance, kept separate             |

RLS on all owned data; authenticated read only for the current mapped profile. Child ownership uses composite FKs. No browser grants to credentials/jobs/OAuth state. All mutations go through caller-verified server commands; worker functions have fixed search_path, narrow grants, generation checks and explicit ownership. A secret/service-role key on normal user requests is not an alternative to RLS. Two-user tests must cover SELECT/INSERT/UPDATE/DELETE, forged mapping parents, RPCs and aggregate views. SQL references alone are not evidence that isolation works.

`SyncRepository` is deliberately not implemented as an in-memory production store. `commit` must atomically validate lease/generation, upsert only newer snapshots, reproject habit evidence, update last success and record the run. `fail` only updates safe run status/next-attempt metadata and reauthorization status where appropriate. Both release leases and reject stale generations. DB failure must roll the whole transaction back. The local SQL suite now covers storage ownership/constraints. Transactional worker generation/lease checks and concurrency tests still require the real repository/commands.

## Credentials and keys

`createCredentialVault` uses Node's standard AES-256-GCM with a random nonce, key version and authenticated user/connection binding. The caller supplies a 32-byte base64 key from a server secret manager, outside Postgres. Ciphertext envelopes belong only in private storage. The helper is implemented/tested; no keys, credentials or encrypted records have been provisioned. Do not accept third-party passwords or session cookies.

Retain old key IDs while decrypting and rewrapping rows, then retire them only after every live record and queued revocation is rewrapped. Never put encryption keys in NEXT_PUBLIC variables or the database. Prefer a managed KMS envelope service when operations justify it; do not build custom cryptography. Record a key recovery/rotation procedure before retaining live refresh tokens. Review provider retention and health-data requirements before activation.

## Scheduling, cache and retries

Use one authenticated server scheduler to enqueue due connections, not one cron per user. Cadence starts conservative (for example every 30–60 minutes), with provider/app quota budgets and jitter. Current-day snapshots may be reused for a short private TTL; manual Sync Now is authenticated, CSRF protected, rate limited and coalesced with existing jobs. Cache keys include owner, connection generation, scopes, date and zone. Cached or failed fetches do not advance last successful sync. Persist cache metadata in PostgreSQL; no cross-user/global private-response caching.

Lease jobs with `FOR UPDATE SKIP LOCKED`, expiration/recovery and a unique dedupe key. Successful jobs must be removed or rescheduled to the next cadence atomically; a retained dedupe key must not permanently block later same-day refreshes. Use bounded batches/time budgets. Rate-limit per provider, account and user using persistent quota state. The implemented `retryDelay` returns a bounded exponential/jittered queue delay and honors Retry-After; it never sleeps inside a web request. Retry network/5xx/rate-limit failures up to five times, then leave a clear retryable status. Auth/schema errors do not loop. No scheduler or quota store is deployed now.

Webhook events enqueue the same reconciliation jobs. Confirm provider-specific challenge and signature/authenticity mechanisms; not every provider supplies an HMAC signature. Deduplicate deliveries, validate known owner/subscription IDs, and re-fetch canonical data with consented access before crediting. Strava asks for acknowledgments within two seconds and supports activity create/update/delete and revocation; see [official webhooks](https://developers.strava.com/docs/webhooks/). Never blindly credit a webhook body. Webhook delivery failure falls back to bounded polling.

## API/reliability matrix and rollout

| Provider | Evidence / activation gate                                                                                                                                                              | Rollout                                                                     |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| WakaTime | [OAuth + summaries](https://wakatime.com/developers); request only required summary scopes, not project/file contents                                                                   | Adapter tested, disabled until auth/DB/OAuth vertical slice                 |
| GitHub   | [Official API](https://docs.github.com/en/graphql/reference); decide complete timestamped/local-day semantics and minimum scopes                                                        | Next provider after WakaTime slice                                          |
| Strava   | [OAuth](https://developers.strava.com/docs/authentication/), [webhooks](https://developers.strava.com/docs/webhooks/); app registration, capacity/review, scopes and data use agreement | After API/data-use review and deletion/revocation tests                     |
| Fitbit   | [Official successor documentation](https://developers.google.com/health) now points new work to Google Health API; verify access, scopes, consent and developer/user data policies      | Planned, not a legacy Fitbit adapter assumption                             |
| Anki     | [AnkiConnect source](https://github.com/FooSoft/anki-connect); optional local desktop helper running alongside Anki                                                                     | Separate local-only bridge, no server fetch of user-provided localhost URLs |
| Duolingo | [Terms](https://www.duolingo.com/terms) not retrievable as readable text in this session; no official permission established                                                            | Blocked; no unofficial adapter or scraping                                  |
| LeetCode | [Terms](https://leetcode.com/terms/) explicitly restrict scraping and unattended processes                                                                                              | Blocked pending explicit authorization; no unofficial adapter               |

Anki needs an opt-in local bridge forwarding numeric review evidence to authenticated habiting endpoints. AnkiConnect on the user's machine is unreachable from hosted Next.js localhost. Do not open port 8765 to the internet, proxy arbitrary LAN addresses, or ask for session cookies. Define pairing/authentication and exact origins before implementation. The AnkiConnect API key, if configured, stays local.

Scalability stays within a modular monolith and durable DB queues initially. Add workers based on measured load. Integrations must not gate privacy/manual tracking/export behind Premium or change provider data use to support targeted ads. Public rollout/monetization requires provider agreement review; no paid services or public activation are included here.

## AI clients through MCP

The owner separately requested AI access on 2026-12-23. `/api/mcp` exposes manual tracker progress and six existing-command tools; it does not activate the third-party provider adapters described above. It reads cloud data using verified account identity and existing RLS; browser-only records remain unavailable. Bearer-capable clients and a dependency-free stdio bridge are implemented. ChatGPT needs private tunnel setup or a separately implemented OAuth authorization server. See [MCP setup and access limits](../operations/mcp-setup.md); no AI provider key, model calls or new OAuth grants are used.
