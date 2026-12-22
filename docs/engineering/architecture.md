# habiting architecture

Last updated: 2026-12-21. Canonical system architecture guide; feature status and dependencies live in [ROADMAP.md](../../ROADMAP.md). The frontend foundation and integration helpers are implemented. Core/quit/integration tables and RLS are now versioned under `supabase/migrations`; none have been applied remotely. The SQL suite passes 609 assertions in hosted CI; the earlier local PostgreSQL initialization was sandbox-blocked. Cloud profile/habit persistence commands below remain proposed; the email session backend is a separate implemented slice described below. See [database scope, tests and staging workflow](../operations/database.md).

## Implemented system

The current Next.js app renders a welcome page, browser-local `/habits` tracker and public integration catalog preview. `src/config` validates foundation configuration and centralizes branding; `src/components` provides browser-local theme controls; `src/domain` implements tested proportional scoring and date utilities. `src/integrations` and `src/server/integrations` provide the fixture-tested import model and WakaTime adapter, not live user synchronization. See [integration boundaries and limitations](integrations.md).

Current stack: Next.js App Router, React, strict TypeScript, Tailwind semantic CSS, Tabler Icons, next-themes and Zod. Vitest and Playwright/axe cover the implemented scope; see [README](../../README.md) for pinned versions/commands and [testing](testing.md) for evidence. Official Descope React/Node SDKs now implement the in-progress email session slice described below. No Supabase application client, durable repository, scheduler or cloud habit route is implemented. Metadata excludes the preview from indexing.

## Browser-local working slice

The owner authorized the local-first `/habits` slice on 2026-12-21, ahead of managed-auth/cloud persistence. `src/features/local-tracker/model.ts` holds validated, pure commands and backup invariants. It reuses core scoring/date utilities; React does not own business rules. `store.ts` reads fresh browser storage under a Web Lock for writes, publishes confirmed saves through `useSyncExternalStore`, receives cross-tab/focus events, and ticks the day on a 15-second timer. Unsupported locking is disclosed as one-tab-only. There are no server mutation endpoints, third-party calls, cloud queues or credentials in this slice.

`habiting.local-tracker.v1` stores a versioned JSON envelope with a confirmed fixed IANA zone, habits, nonoverlapping dated active/settings intervals and immutable day keys/snapshots. Counters clamp atomic local deltas; checkboxes use explicit state and expected versions. Every write rechecks the local day. Settings/archive/restore changes begin tomorrow; old eligible dates without rows remain zero and archive gaps remain untracked. No background zero rows or fabricated starter history are created.

Backups are limited to 2 MB, 200 habits and 20,000 explicit day rows. Imports validate format, targets, dates, UUID uniqueness, interval continuity, same-habit settings references and matching snapshots; replacement requires an explicit confirmation preview. Corrupt data is preserved for recovery export and failed storage writes do not appear saved. The initial zone is fixed; zone changes, manual reordering, permanent tracker deletion, authentication and cloud synchronization remain later work. Browser storage is unencrypted and origin-scoped, so export/restore is required when changing site URLs or devices. Device time is authoritative only for this local prototype.

## Proposed private backend

The remaining sections distinguish versioned storage from target application behavior; none are working deployed controls. Their implementation belongs to the corresponding MVP and later roadmap items. The stack direction is approved for evaluation; the managed-auth provider remains provisional until the real proof passes.

## Boundaries

One Next.js App Router app contains pages, accessible components, Route Handlers, and domain services. Keep `src/domain` pure TypeScript for scoring, date rules, and eventual streak calculations; `src/server` contains verified identity, authorization and persistence; `src/features` holds feature UI and queries. `src/config/brand.ts` centralizes the working name. Theme CSS owns semantic tokens. Use Tabler Icons per [Design guide](../product/design.md). Extract shared packages only when the Expo app actually begins.

Request path: UI → validated API command → provider-verified identity → application user mapping → PostgreSQL transaction under the user's RLS context → authoritative result. Route Handlers provide an eventual native-compatible API; server components/actions may call the same services. No duplicated scoring or authorization rules.

The owner has now explicitly scoped the browser-local habit model under MVP-21 to precede cloud persistence. It is not cloud sync. The MVP still requires authenticated backend persistence before the phase is complete. Use component state initially; add TanStack Query when server state exists. Start cross-device sync with focus/reconnect refetch plus short polling while visible; introduce authenticated Realtime only if needed. Do not cache private responses in shared/CDN caches.

## Identity and RLS

Application user IDs are UUIDs independent of provider subjects. External subjects are opaque text. A `profiles` row maps a verified `(auth_issuer, auth_subject)` pair to one internal ID, with a unique constraint. Issuer includes the provider project/environment boundary. Never cast arbitrary external subjects to UUID or assume `auth.uid()` supports them.

Prove Supabase's supported custom OIDC/provider integration before selecting Descope. Verify discovery, signing algorithm, trusted issuer/audience, token role, expiry and claims with established SDKs. RLS resolves `auth.jwt()` issuer/subject to the internal profile and requires the agreed completed-login assurance. Own-profile SELECT uses a direct issuer/subject match; other tables reference that mapping, avoiding recursive profile policies. Profile creation is a trusted idempotent operation; clients cannot edit identity or role columns. SELECT policies default deny; the two permitted column-limited UPDATE paths specify USING and WITH CHECK. Other client writes have no grants/policies. `private.auth_trust` is empty, so no session is authorized until the separate real provider proof and reviewed trust configuration. See the [exact authorization contract](../operations/database.md).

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

## Managed email login session slice

MVP-22 adds `/login` and `/account`, a versioned managed flow under `config/descope`, and server-only provider/cookie handlers under `src/server/auth`. The SDK flow owns signup, passwords, code sending/verification and recovery. It always passes successful password login through email OTP before adding a secured policy claim; recovery returns to fresh login. Google and passwordless alternatives are absent.

The React SDK uses `persistTokens=false` and no stored last-user data. On success, it sends provider tokens once to the same-origin completion endpoint, bound to an HttpOnly ten-minute nonce. The backend SDK verifies signature/project/audience, subject, expiry, token kind, both methods and the secured flow policy, then installs host-only HttpOnly cookies. HTTPS uses `__Host-` names, Secure and SameSite=Lax. Session cookie expiry follows the token; refresh is capped at 30 days and provider expiry. No custom JWT/session is minted. The account shell exposes no private record; its no-store session API validates every read and returns status/expiry only. POST refresh uses the provider, revalidates assurance and replaces rotated tokens; sign-out revokes the provider refresh and clears cookies. Client Web Locks serialize cooperating refresh/sign-out calls.

An exact canonical `AUTH_ORIGIN` prevents host-derived redirect/CSRF decisions. Requests from other deployment aliases are directed to that stable sign-in origin. Provider setup/live proof and application deployment are separate evidence; see [setup](../operations/authentication-setup.md). Auth does not yet provision Supabase profiles, activate RLS trust, associate existing local habits with users or synchronize anything. The local tracker remains explicitly guest/browser-local.
