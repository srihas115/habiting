# Architecture proposal

Status: design only, pending owner review and authentication proof. No schema below has been applied.

## Boundaries

One Next.js App Router app contains pages, accessible components, Route Handlers, and domain services. Keep `src/domain` pure TypeScript for scoring, date rules, and eventual streak calculations; `src/server` contains verified identity, authorization and persistence; `src/features` holds feature UI and queries. `src/config/brand.ts` centralizes the working name. Theme CSS owns semantic tokens. Use Tabler Icons per [DESIGN.md](../DESIGN.md). Extract shared packages only when the Expo app actually begins.

Request path: UI → validated API command → provider-verified identity → application user mapping → PostgreSQL transaction under the user's RLS context → authoritative result. Route Handlers provide an eventual native-compatible API; server components/actions may call the same services. No duplicated scoring or authorization rules.

Start Phase 1 with an explicitly labeled browser-local prototype adapter using synthetic/user-entered local data. It is not cloud sync. Phase 2 replaces the adapter with authenticated API commands. Use component state initially; add TanStack Query when server state exists. Start cross-device sync with focus/reconnect refetch plus short polling while visible; introduce authenticated Realtime only if needed. Do not cache private responses in shared/CDN caches.

## Identity and RLS

Application user IDs are UUIDs independent of provider subjects. External subjects are opaque text. A `profiles` row maps a verified `(auth_issuer, auth_subject)` pair to one internal ID, with a unique constraint. Issuer includes the provider project/environment boundary. Never cast arbitrary external subjects to UUID or assume `auth.uid()` supports them.

Prove Supabase's supported custom OIDC/provider integration before selecting Descope. Verify discovery, signing algorithm, trusted issuer/audience, token role, expiry and claims with established SDKs. RLS resolves `auth.jwt()` issuer/subject to the internal profile and requires the agreed completed-login assurance. Own-profile SELECT uses a direct issuer/subject match; other tables reference that mapping, avoiding recursive profile policies. Profile creation is a trusted idempotent operation; clients cannot edit identity or role columns. All policies default deny and specify both USING and WITH CHECK.

If supported token trust cannot enforce the complete flow, stop selection and revisit the provider. Do not solve it by granting normal requests a service-role key, implementing custom sessions, or minting application JWTs. [Authentication proof](authentication.md) is a Phase 0 gate.

## Initial tables (Phase 2)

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

Each child uses composite foreign keys `(parent_id,user_id)` referencing an equally owned parent; a valid foreign ID must not bypass ownership. Index owner/date and parent/date access paths. Targets are positive integers, booleans require target 1, and progress has `0 <= progress_count <= target_snapshot`. Validation and DB constraints both apply. Historical intervals resolve targets and eligibility even when no progress row was ever written. Store type/unit history so changing a checkbox into a counter does not reinterpret old data. Snapshots are server-controlled and match the selected history version. Restoring a habit opens a new active interval; archive gaps remain excluded.

Do not create zero rows for every user at midnight. Reads expand eligible dates from history and left join progress, treating eligible missing rows as zero. UTC timestamps do not replace local-date keys. Proposed next-day settings edits and zone-change behavior are in [requirements](requirements.md).

## Mutation protocol (Phase 2)

Counter command: habit ID, expected displayed date, delta +1/-1, and stable request UUID. The server derives identity and date, rejects stale-date commands with the new date, validates eligibility, and transactionally locks the habit/day state. Materialize the day record if absent using the authoritative dated settings, deduplicate the request, apply a clamped atomic delta, increment version, persist the receipt, and return confirmed count/target/date. A receipt conflict with a different payload is rejected. Concurrent commands with different IDs both apply within target bounds; duplicate IDs apply once.

Checkbox commands set an explicit desired state, with version conflict detection; a retry is not a toggle. Edit/archive commands lock the same parent and append settings intervals transactionally. RPCs prefer invoker rights so RLS still applies; any necessary definer function needs narrow grants, fixed search_path and explicit identity checks.

The UI serializes rapid commands per habit locally, optimistically recomputes score, and reconciles authoritative versions. Failed requests retain a clear retry/error state, never silently disappear. Refetch after uncertain outcomes before replaying the same request ID. No offline write queue before Phase 6. Receipt retention must exceed the supported retry window; never replay an expired receipt as a fresh command.

## Later schema additions (create only in the named phase)

Phase 3: `quit_streaks` (owner/name/start instant/local date), `streak_settings_history` (dated mode/active intervals), `streak_events` (UTC event, immutable local date/zone, optional private note, request ID), `streak_checkins` (unique streak/date projection with correction state), and `achievements` (owner/entity/milestone/achieved date with uniqueness). Composite ownership FKs apply throughout. Check-in uniqueness survives correction; correction updates the projection with an audit event. Resets append events; multiple same-date resets yield one reset-day outcome. Keep mode changes dated and derive longest/current periods from history. Future-start timestamps are rejected.

Phase 4 derives analytics rather than storing an independent truth. Build views/functions that preserve caller RLS; avoid definer views leaking other users' aggregates. Achievement history survives resets but deliberate tracker/account deletion follows deletion policy.

Phase 9 adds entitlements, trials, purchases, and webhook receipts. No billing tables or SDKs now.
