# habiting architecture

Last updated: 2026-12-25. Canonical system architecture guide; feature status and dependencies live in [ROADMAP.md](../../ROADMAP.md). The frontend foundation and integration helpers are implemented. Core/quit/integration tables and RLS are now versioned under `supabase/migrations`; none have been applied remotely. The SQL suite passes 609 assertions in hosted CI; the earlier local PostgreSQL initialization was sandbox-blocked. Normalized profile/habit persistence commands below remain proposed. A separate Google-account tracker document/receipt slice is now implemented and locally verified on `feat/cloud-sync`, pending hosted activation; see below. See [database scope, tests and staging workflow](../operations/database.md).

## Implemented system

The current source renders a welcome page, authenticated `/habits` tracker and public integration catalog preview. Without a configured database, tracking remains account-separated and browser-local; configured cloud mode uses the separate document repository. The source is merged into the READY/protected dev Preview through PR #6. Cloud code is present but inactive until database setup; the active dev fallback and older hosted tracker versions store records locally. `src/config` validates foundation configuration and centralizes branding; `src/components` provides browser-local theme controls; `src/domain` implements tested proportional scoring and date utilities. `src/integrations` and `src/server/integrations` provide the fixture-tested import model and WakaTime adapter, not live user synchronization. See [integration boundaries and limitations](integrations.md).

Current stack: Next.js App Router, React, strict TypeScript, Tailwind semantic CSS, Tabler Icons, next-themes and Zod. Vitest and Playwright/axe cover the implemented scope; see [README](../../README.md) for pinned versions/commands and [testing](testing.md) for evidence. Auth.js (`next-auth` 4.24.15) implements Google sign-in. The authenticated tracker API and account-document PostgreSQL repository are implemented; cloud activation is pending, while the account-local fallback is active on dev. Normalized cloud profiles, provider repositories and schedulers remain future work. Metadata excludes the preview from indexing.

The web habit and quit editors share `src/features/habit-icons/picker.tsx`, rendering and pure icon validation. Curated icons use stable `icon:` IDs; restaurant and gym catalogs add bundled PNG brand marks under `public/icons/restaurants` and `public/icons/gyms` alongside the existing Tabler/custom vectors. `src/features/habit-icons/brands.ts` combines the category catalogs for rendering/search; each catalog supplies its IDs to shared validation. The server, local records and backup imports accept the same allowlist. Display resolves each brand ID to a bundled path without third-party requests or a storage-format migration; [restaurant provenance](../../public/icons/restaurants/README.md) and [gym provenance](../../public/icons/gyms/README.md) record the sources. A theme-independent light image backdrop preserves the visibility of dark brand marks. Native app pickers are separate.

## Browser-local working slice

The owner authorized the local-first `/habits` slice on 2026-12-21, ahead of managed-auth/cloud persistence. `src/features/local-tracker/model.ts` holds validated, pure commands and backup invariants. It reuses core scoring/date utilities; React does not own business rules. `store.ts` reads fresh browser storage under a Web Lock for writes, publishes confirmed saves through `useSyncExternalStore`, receives cross-tab/focus events, and ticks the day on a 15-second timer. Unsupported locking is disclosed as one-tab-only. There are no server mutation endpoints, third-party calls, cloud queues or credentials in this slice.

`habiting.local-tracker.v1` stores a versioned JSON envelope with a confirmed IANA zone (chosen once at account creation; editable in Profile from 2026-12-22, applying from that moment while recorded days keep their dates and `recordedTimeZone`), habits, nonoverlapping dated active/settings intervals and immutable day keys/snapshots. Counters clamp atomic local deltas; checkboxes use explicit state and expected versions. Every write rechecks the local day. Delete (formerly archive) and restore begin tomorrow by default, or today if the account's `preferences.deleteTiming` is `now` or the user chooses so when asked; a delete from today removes that habit's row for today. Trackers created from 2026-12-23 record `createdAt` for the Settings "tracking since" stopwatch; older ones fall back to their first habit's `createdAt`. Target/type/unit edits begin today or tomorrow by the user's choice per edit (owner decision 2026-12-23): from today, the habit's settings from today are replaced and today's row is re-tied to them with its count capped at the new target (a checked box counts as 1); earlier dated settings and rows are untouched; old eligible dates without rows remain zero and archive gaps remain untracked. No background zero rows or fabricated starter history are created.

Backups are limited to 2 MB, 200 habits and 20,000 explicit day rows. Imports validate format, targets, dates, UUID uniqueness, interval continuity, same-habit settings references and matching snapshots; replacement requires an explicit confirmation preview. Corrupt data is preserved for recovery export and failed storage writes do not appear saved. The initial zone is fixed; zone changes, manual reordering, permanent tracker deletion, authentication and cloud synchronization remain later work. Browser storage is unencrypted and origin-scoped, so export/restore is required when changing site URLs or devices. Device time is authoritative only for this local prototype.

## Proposed private backend

The remaining sections distinguish versioned storage from target application behavior; none are working deployed controls. Their implementation belongs to the corresponding MVP and later roadmap items. The stack direction is approved for evaluation; the managed-auth provider remains provisional until the real proof passes.

## Boundaries

One Next.js App Router app contains pages, accessible components, Route Handlers, and domain services. Keep `src/domain` pure TypeScript for scoring, date rules, and eventual streak calculations; `src/server` contains verified identity, authorization and persistence; `src/features` holds feature UI and queries. `src/config/brand.ts` centralizes the working name. Theme CSS owns semantic tokens. Use Tabler Icons per [Design guide](../product/design.md). Extract shared packages only when the Expo app actually begins.

Request path: UI → validated API command → provider-verified identity → application user mapping → PostgreSQL transaction under the user's RLS context → authoritative result. Route Handlers provide an eventual native-compatible API; server components/actions may call the same services. No duplicated scoring or authorization rules.

The owner has now explicitly scoped the browser-local habit model under MVP-21 to precede cloud persistence. It is not cloud sync. The MVP still requires authenticated backend persistence before the phase is complete. Use component state initially; add TanStack Query when server state exists. Start cross-device sync with focus/reconnect refetch plus short polling while visible; introduce authenticated Realtime only if needed. Do not cache private responses in shared/CDN caches.

## Identity and RLS

Application user IDs are UUIDs independent of provider subjects. External subjects are opaque text. A `profiles` row maps a verified `(auth_issuer, auth_subject)` pair to one internal ID, with a unique constraint. Issuer includes the provider project/environment boundary. Never cast arbitrary external subjects to UUID or assume `auth.uid()` supports them.

Prove a supported way for Supabase to trust the signed-in identity (see the Google sign-in open design question below) before activating trust. Verify discovery, signing algorithm, trusted issuer/audience, token role, expiry and claims with established SDKs. RLS resolves `auth.jwt()` issuer/subject to the internal profile and requires the agreed completed-login assurance. Own-profile SELECT uses a direct issuer/subject match; other tables reference that mapping, avoiding recursive profile policies. Profile creation is a trusted idempotent operation; clients cannot edit identity or role columns. SELECT policies default deny; the two permitted column-limited UPDATE paths specify USING and WITH CHECK. Other client writes have no grants/policies. `private.auth_trust` is empty, so no session is authorized until the separate real provider proof and reviewed trust configuration. See the [exact authorization contract](../operations/database.md).

If supported token trust cannot enforce the complete flow, stop selection and revisit the provider. Do not solve it by granting normal requests a service-role key, implementing custom sessions, or minting application JWTs. [Authentication proof](authentication.md) is an MVP prerequisite (formerly a Phase 0 gate).

## Versioned initial tables (Phase 1 MVP; not remotely applied)

| Table                  | Key fields and invariants                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| profiles               | UUID id; unique issuer + text subject; display_name, validated IANA timezone, theme enum, onboarding_completed_at, UTC created/updated times                                              |
| user_preferences       | user_id primary/FK; confetti true, sound false, haptics preference; timestamps                                                                                                            |
| timezone_changes       | id, user_id, old_zone, new_zone, effective UTC instant; immutable audit                                                                                                                   |
| habits                 | UUID id, user_id, current name/description/icon/color token, sort_order; UTC timestamps; unique (id,user_id)                                                                              |
| habit_settings_history | id, habit_id, user_id, effective local-date interval [from,to), active flag, tracking_type, daily_target, unit; no overlapping intervals per habit                                        |
| habit_progress         | habit_id, user_id, local_date, settings_version_id, progress_count, target_snapshot, tracking_type_snapshot, recorded_timezone, version, timestamps; primary/unique (habit_id,local_date) |
| mutation_receipts      | user_id, request_id, operation/payload fingerprint, result, recorded date, created_at; unique (user_id,request_id)                                                                        |
| feedback_reports       | id, user_id, type, title, description, optional reproduction fields, consented sanitized diagnostics, private attachment reference, status, timestamps                                    |

Each child uses composite foreign keys `(parent_id,user_id)` referencing an equally owned parent; a valid foreign ID must not bypass ownership. Index owner/date and parent/date access paths. Targets are positive integers, booleans require target 1, and progress has `0 <= progress_count <= target_snapshot`. Validation and DB constraints both apply. Historical intervals resolve targets and eligibility even when no progress row was ever written. Store type/unit history so changing a checkbox into a counter does not reinterpret old data. Snapshots are client-read-only and constrained to the selected history target/type and active date interval. Trusted commands that lock parents and preserve history remain unimplemented. Restoring a habit opens a new active interval; archive gaps remain excluded.

Do not create zero rows for every user at midnight. Reads expand eligible dates from history and left join progress, treating eligible missing rows as zero. UTC timestamps do not replace local-date keys. Approved next-day target/archive settings edits and zone-change behavior are in [requirements](../product/requirements.md).

## Proposed mutation protocol (Phase 1 MVP)

Counter command: habit ID, expected displayed date, delta +1/-1, and stable request UUID. The server derives identity and date, rejects stale-date commands with the new date, validates eligibility, and transactionally locks the habit/day state. Materialize the day record if absent using the authoritative dated settings, deduplicate the request, apply a clamped atomic delta, increment version, persist the receipt, and return confirmed count/target/date. A receipt conflict with a different payload is rejected. Concurrent commands with different IDs both apply within target bounds; duplicate IDs apply once.

Checkbox commands set an explicit desired state, with version conflict detection; a retry is not a toggle. Edit/archive commands lock the same parent and append settings intervals transactionally. RPCs prefer invoker rights so RLS still applies; any necessary definer function needs narrow grants, fixed search_path and explicit identity checks.

The proposed tracking UI must serialize rapid commands per habit locally, optimistically recompute score, and reconcile authoritative versions. Failed requests must retain a clear retry/error state rather than silently disappearing. Refetch after uncertain outcomes before replaying the same request ID. Offline write queues belong to Phase 5 PWA work, after explicit conflict/privacy design. Receipt retention must exceed the supported retry window; never replay an expired receipt as a fresh command.

## Quit storage and later schema additions

Phase 1 MVP quit/history tables are now included in the second versioned migration, with no application commands or streak engine: `quit_streaks` (owner/name/start instant/local date), `streak_settings_history` (dated mode/active intervals), `streak_events` (UTC event, immutable local date/zone, optional private note, request ID), `streak_checkins` (unique streak/date projection with correction state), and `achievements` (owner/entity/milestone/achieved date with uniqueness). Composite ownership FKs apply throughout. Check-in uniqueness survives correction; correction updates the projection with an audit event. Resets append events; multiple same-date resets yield one reset-day outcome. Keep mode changes dated and derive longest/current periods from history. Future-start timestamps are rejected.

Phase 2 derives analytics rather than storing an independent truth. Build views/functions that preserve caller RLS; avoid definer views leaking other users' aggregates. Achievement history survives resets but deliberate tracker/account deletion follows deletion policy.

The third migration includes the integration storage described in [Integrations](integrations.md), following the owner's explicit schema request. It does not implement or activate Phase 3 workers/OAuth. Future OAuth states/webhook receipts and reported external streaks still wait for their workflows. Phase 4 may add entitlements/purchases and payment webhook receipts only after the monetization decision and implementation approval. No billing tables or SDKs exist now; do not assume a trial or subscription model.

## Google sign-in session slice

MVP-22 adds `/login`, `/account` and one Auth.js catch-all route, `src/app/api/auth/[...nextauth]/route.ts`. Server-only options live in `src/server/auth/options.ts`; `src/config/auth.ts` validates the four variables together and reports only field names. The owner replaced the earlier Descope password/email-code flow with Google-only sign-in and removed Descope on 2026-12-21.

Auth.js (`next-auth` 4.24.15) owns the OAuth code flow with PKCE and `state`, Google OpenID discovery and ID-token validation. habiting accepts only the `google` provider with `email_verified === true`. Sessions use the JWT strategy: an encrypted, HttpOnly, SameSite=Lax cookie (Secure, with `__Secure-` names on HTTPS) that lasts 30 days. The session callback exposes only name, email and picture to pages. Redirects are restricted to the configured origin. No custom crypto, token minting or password storage exists in app code.

All four auth variables are configured for Vercel Preview on `feat/google-login` and `dev`, with independent session secrets and a shared non-production Google client; the feature rebuilt READY on 2026-12-22. Dev awaits the code merge. Production remains unconfigured for Google; real sign-in and Google Console settings are unverified. See [deployment evidence](../operations/deployment.md#google-preview-environment-configuration-2026-12-22).

`NEXTAUTH_URL` is the exact canonical origin. Auth.js prefers it over forwarded host headers, and the login and habits pages redirect other deployment aliases to it, so Google's registered redirect URI always matches. With no configuration, the route returns 503 no-store responses.

There is no database adapter yet. The token keeps Google's stable subject (`sub`) for a future `(issuer, subject)` profile mapping. **Open design question:** Auth.js session cookies are encrypted for this app only, so Supabase RLS cannot verify them directly. Before cloud habit storage, choose between server-owned data access that sets a verified user-scoped database context, and a provider whose tokens Supabase can verify. Do not introduce custom token minting or privileged keys for normal user operations without an explicit decision. Auth does not provision profiles, activate RLS trust, associate local habits or synchronize anything. The local tracker remains explicitly guest/browser-local.

## First Google-account cloud tracker

`feat/cloud-sync` reuses the validated MVP-21 document/model for initial multi-device tracking. `habiting_sync.accounts` maps Google's issuer/opaque subject to an independent UUID and stores the tracker document/revision; `habiting_sync.receipts` records request fingerprints. This deliberately preserves existing dated settings, timezone and backup compatibility without claiming the earlier normalized profile/habit/quit/integration commands are implemented. [Setup and activation review](../operations/cloud-sync-setup.md) records the separate migration and target. No remote schema is applied.

```mermaid
flowchart LR
  Web[Desktop browser] --> API[Authenticated tracker API]
  Phone[Phone browser] --> API
  API --> Session[Auth.js cookie verification]
  Session --> DB[Restricted PostgreSQL transaction with forced RLS]
  DB --> State[Account document and retry receipts]
```

Server-only `pg` access is the selected trust path for this slice. Auth.js verifies the Google session; the API derives the opaque subject and sets issuer/subject with transaction-local PostgreSQL settings. The driver rejects superuser/BYPASSRLS and non-application roles, verifies TLS, and uses parameterized queries. RLS enforces ownership of accounts and receipts, including writes; identity columns are not writable. A row lock serializes each account's mutations, counters use the current server state, checkbox versions reject conflicts, import replacement uses compare-and-set revision, and receipts deduplicate retries atomically. There is no service-role use, minted database JWT, or direct browser Data API access. The older normalized `private.auth_trust` gate remains empty.

The client keeps cloud data in memory, polls while visible and refetches on focus/reconnect. It blocks further edits after an uncertain response until the same request is retried. `/habits` and the API require sign-in. Sign-out immediately locks the tracker, calls Auth.js, verifies empty session state and clears/broadcasts the lock; other accounts get independent documents. Explicit local import retains the original archive and date history, and marks its account before upload. No offline mutation queue is present.

Local unit/browser checks and actual PostgreSQL isolation/concurrency tests pass; browser cloud requests are mocked, and hosted activation/full two-device acceptance remain pending. Limit the first slice to the protected staging Preview. This is not native mobile, normalized cloud profiles, global session revocation, account deletion, retention/backup operations or a complete private alpha.

Before cloud activation, the authenticated API can supply a stable local cache namespace derived from the Google issuer/subject and server time. The client keeps validated account-specific records in browser storage, rechecks authentication before every save and uses Web Locks for same-account tab writes. No habit payload reaches the API in this local mode. This is a separate on-device cache, not a cloud authorization credential. A configured database error fails visibly instead of switching storage silently. Enabling cloud later offers explicit import of that account's local cache. No new backend or auth provider is added by this fallback.

## AI tool access (2026-12-23)

`src/app/api/mcp/route.ts` implements stateless MCP Streamable HTTP; `src/server/mcp/tools.ts` maps six tools to the existing read/command repository. Identity comes only from the verified existing mobile bearer, with the same restricted database role and RLS. Tool input never supplies account identity. Writes require a stable UUID and explicit expected local date; existing durable receipts handle retries. No MCP-specific database migration, provider calls or separate tracking rules are introduced. Current per-request metadata/discovery coexists with legacy initialization. The optional `scripts/mcp-stdio.mjs` only forwards authenticated requests. See [MCP setup](../operations/mcp-setup.md) for protocol versions, credential authority, ChatGPT prerequisites and limits.

## Per-habit activity history

`src/features/progress/habit-activity.ts` builds a rolling 365-day view from one habit's dated settings and its existing progress records. It reuses `settingsOn`, calendar-label arithmetic and `progressFraction`, preserving historical targets, type changes and deleted gaps. Eligible dates without records contribute zero; untracked dates are excluded from averages. No history is fabricated and no storage/API/schema is added. `HabitActivityChart` renders only when a habit's Activity disclosure is expanded. Its SVG is a compact visual with hover descriptions; full-size HTML date and previous/next controls expose exact dated counts and targets, and Open this day changes the existing tracking date for corrections. This is a habits-only web slice, separate from the planned overall annual Progress view and native charts.

### iOS Home Screen widgets

The iOS app writes seven daily scores, weekday labels, today's completion totals and a local midnight expiry to the shared App Group. The WidgetKit extension reads this summary without credentials or network access. The app refreshes it when applying tracker data or returning to the foreground. Hidden habits are excluded. Sign-out and an app PIN clear the summary and request a timeline reload. iOS controls reload timing, so a previously rendered snapshot can remain visible briefly. At tracker midnight the timeline switches to an unavailable state until the app updates the summary.

### Optional tracker encryption

The cloud repository can encrypt the serialized account document with AES-256-GCM before PostgreSQL receives it. Each write uses a fresh 96-bit nonce, a 128-bit tag and authenticated context including the account UUID and format version. Decryption and validation precede tracker operations. The authenticated web and mobile APIs still return plaintext to the account owner. See the [rollout guide](../operations/cloud-sync-setup.md#tracker-encryption-rollout).
