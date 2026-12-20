# habiting roadmap

Last updated: 2026-12-20. This is the central reference for progress, priorities, dependencies, limitations, and future direction. Update it with each relevant change; a listed feature is not permission to implement it.

habiting makes incremental effort visible: build positive habits, leave unwanted behaviors behind, and recognize consistency without requiring perfection. Private tracking comes first; integrations and future platforms build on the same trusted records.

## Current state and evidence

**Phase 1 is in progress at the foundation stage; no phase is complete.** The app runs locally with a responsive welcome page, light/dark/system themes, pure scoring/date utilities, and a public integration catalog preview. There is no working habit entry, account system, applied database schema, private backend, live provider connection, or scheduler. The foundation is deployed publicly on main; the Git-sourced dev Preview is READY and requires Vercel sign-in. The catalog does not connect accounts or fetch personal activity. Versioned core/quit/integration storage migrations and a synthetic SQL suite now exist locally; nothing was applied remotely. PostgreSQL initialization was blocked by sandbox shared-memory permissions, so SQL checks remain unrun. See [database scope and operator instructions](docs/operations/database.md).

The most recent recorded local validation passed **61 unit tests, 15 Playwright/axe browser tests, lint, strict TypeScript, formatting, and production build**. For this schema change, `npm run check` stopped at missing Prettier because app dependencies are absent, and `npm run test:db` stopped at sandbox-denied PostgreSQL shared memory; no new app or SQL pass is claimed. See [testing evidence](docs/engineering/testing.md).

Source publication: [PR #1 — Publish habiting foundation and integration preview](https://github.com/srihas115/habiting/pull/1) was merged normally as `ffc7a02`; `dev` was created from that merge. The fully merged source branch was subsequently deleted locally and on GitHub at the owner's request; its commits remain in main/dev history. Hosted verification for `ffc7a02` passed; a passing check is not a deployment or complete MVP. No feature issues have been created yet; roadmap IDs below are local tracking IDs, not GitHub issue numbers.

## Status, priority, and dependency conventions

- `[x]` **Completed**: the exact stated scope exists and has relevant verification. A tested helper does not mean the full user feature works.
- `[ ]` **In progress**: an explicitly started milestone with work remaining.
- `[ ]` **Planned**: defined, unimplemented work; no delivery date implied.
- `[ ]` **Blocked**: cannot proceed until its named prerequisite or decision is resolved.
- `[ ]` **Deferred**: deliberately postponed or unprioritized.

Priority: **P0** correctness/privacy/MVP prerequisite; **P1** next useful improvement; **P2** later value; **P3** exploratory. Complexity: **S** small bounded change; **M** several components/tests; **L** substantial workflow; **XL** multiple dependent workflows. These are relative estimates, not time commitments. Dependencies refer to roadmap or decision IDs. Shared prerequisites do not require unrelated features in a phase to be finished first.

## Phase 1 — Minimum Viable Product (MVP)

- [ ] **MVP-00 — Deliver a usable private MVP** · **In progress** · P0 · XL · depends: MVP-01–MVP-16. Foundations exist; the account and tracking workflows remain unimplemented.
- [x] **MVP-01 — Web project foundation** · **Completed** · P0 · M · depends: none. Next.js App Router, strict TypeScript, pinned Node/packages, lint/format scripts and CI configuration. Evidence: [README](README.md), [package.json](package.json), [workflow](.github/workflows/ci.yml), [PR #1](https://github.com/srihas115/habiting/pull/1).
- [x] **MVP-02 — Responsive minimalist design preview** · **Completed** · P1 · M · depends: MVP-01. Welcome page, centralized brand, semantic tokens and Tabler Icons; desktop/mobile browser smoke coverage. This is not the Habits/Quit application interface. See [design direction](docs/product/design.md).
- [x] **MVP-03 — Light, dark, and system appearance** · **Completed** · P1 · S · depends: MVP-01. Working controls and browser-local preference; reload/system-change tests pass. Account-wide preference synchronization remains part of MVP-05.
- [ ] **MVP-04 — Managed authentication proof and provider decision** · **Blocked** · P0 · L · depends: OPS-01. Resolve DEC-01 by validating password followed by email code on fresh login, Google, verified email, recovery, sessions and database token trust. Descope remains the first candidate, not a final selection. See [auth checklist](docs/engineering/authentication.md).
- [ ] **MVP-05 — User authentication and account management** · **Planned** · P0 · L · depends: MVP-04, MVP-07. Registration, login/logout, protected routes, profile/time zone, persisted preferences, safe linking and session management. Reauthenticated account deletion and retention rules precede public availability.
- [ ] **MVP-06 — Google OAuth, email/password, and two-step authentication** · **Planned** · P0 · L · depends: MVP-04, MVP-07. Require verified email and server-enforced completion of the selected login sequence. Email OTP/device verification must not be mislabeled as an equivalent second factor without proof. See DEC-01.
- [ ] **MVP-07 — Database setup and ownership security** · **In progress** · P0 · L · depends: OPS-01, MVP-04. Versioned migrations now define core/quit/integration tables, issuer/opaque-subject mapping, RLS and parent/owner constraints; a two-user synthetic SQL suite and installed-tools-only runner/CI step are authored. Evidence: [migrations](supabase/migrations), [tests](supabase/tests/schema.test.sql), [database guide](docs/operations/database.md). PostgreSQL initialization is sandbox-blocked; SQL execution, real token trust, remote application, trusted provisioning and atomic/idempotent commands remain unverified/unimplemented. Trust defaults to deny all.
- [ ] **MVP-08 — Password recovery** · **Planned** · P0 · M · depends: MVP-04. Provider-managed reset, expired/invalid links, appropriate session revocation and non-enumerating responses, including recovery with the selected second-step configuration.
- [x] **MVP-09 — Proportional scoring and local-date utilities** · **Completed** · P0 · M · depends: MVP-01. Pure functions and tests for partial credit, bounds, rounding, explicit zones and DST/calendar arithmetic. No persisted daily rollover or streak engine is implied. See [domain code](src/domain/scoring.ts) and [testing](docs/engineering/testing.md).
- [ ] **MVP-10 — Good habit tracking** · **Planned** · P0 · L · depends: MVP-07, MVP-09. Create/edit/reorder/archive/restore daily boolean/counter habits, bounded corrections, immediate partial scoring, dated target history, modest celebrations and accessible feedback. Next-day target/archive policy was already approved.
- [ ] **MVP-11 — Bad/unwanted habit and quit tracking** · **Planned** · P0 · L · depends: MVP-07, MVP-12. Automatic and manual-check-in modes, supportive reset, optional private reflection, and retained personal bests/achievements. Missing data must not imply a relapse. Quit storage is now versioned under MVP-07; no quit commands or workflow exist.
- [ ] **MVP-12 — Streak calculation and activity history** · **Planned** · P0 · L · depends: MVP-07, MVP-09. Dated events, pending/missed/reset distinctions, duplicate prevention, mode history, milestones, configured-zone rollover and immutable historical dates. Detailed analytics belong to Phase 2. Storage for dated modes, events, projections and milestones is versioned under MVP-07; calculation/correction commands and SQL execution are still pending.
- [ ] **MVP-13 — Editable starter habits and onboarding** · **Planned** · P1 · M · depends: MVP-05, MVP-10. Optional, skippable, idempotent suggestions starting at zero. No fabricated history or assumed sensitive categories.
- [ ] **MVP-14 — Responsive application navigation and accessibility baseline** · **Planned** · P0 · M · depends: MVP-02, MVP-10, MVP-11. Habits/Quit/Progress/Profile desktop sidebar and mobile bottom navigation, keyboard/screen-reader access, touch targets, reduced motion, and useful empty/loading/error states.
- [ ] **MVP-15 — Reliable persistence and multi-device synchronization** · **Planned** · P0 · L · depends: MVP-05, MVP-07, MVP-10. Server truth, optimistic reconciliation, atomic counters, retry deduplication, focus/reconnect refresh and overnight rollover. Offline writes wait until Phase 5.
- [ ] **MVP-16 — Private preview deployment and consenting alpha feedback** · **Blocked** · P0 · M · depends: OPS-02, MVP-05–MVP-08, MVP-10–MVP-15. Separate environments, actual access protection, verified isolation, basic private bug reports, manual desktop/mobile review and 3–5 consenting testers. A public launch is a separate release decision.
- [x] **MVP-17 — Foundation hosting and main/dev environments** · **Completed** · P0 · M · depends: MVP-01, MVP-02. PR #1 merged, source history retained after the requested branch cleanup, main/dev configured in one Vercel Hobby project. Production and Git-triggered dev Preview are READY; public `/` and catalog return HTTP 200, dev redirects to Vercel sign-in. Evidence: [deployment guide](docs/operations/deployment.md). This does not complete MVP-16, authentication, RLS or private alpha testing.

- [x] **MVP-18 — Repository organization and offline dependency consistency** · **Completed (static scope)** · P1 · S · depends: MVP-01. Indexed product/engineering/operations/archive guides; obsolete redirects removed; test configs moved under `tests` with roots, alias, server working directory and report paths preserved. Evidence: [documentation index](docs/README.md), [test configuration](tests/vitest.config.ts), [verification](docs/engineering/testing.md). Offline manifest/lock comparison, 340 required dependency edges, 69 peer ranges, applicable Node engines, local links and config-path checks pass. No versions were changed; installed dependencies, runtime test/build verification and SQL execution remain unavailable under the current no-install/sandbox constraints.

- [ ] **MVP-19 — Repair branch verification and preview configuration** · **In progress** · P0 · S · depends: MVP-01, MVP-17. [PR #3](https://github.com/srihas115/habiting/pull/3) failed lint on a double-space regex and Preview build validation on missing `APP_ORIGIN`. Replaced the runner's notice matcher with a whitespace quantifier; added exact Vercel staging-preview origin inference with explicit-origin precedence and production enforcement, plus regression tests. Hosted rerun pending; no local dependency installation, hosted config/access change or remote database migration.

**Exit evidence:** independent users can authenticate/recover, privately log/correct both tracking types, retain history across midnight and devices, understand starter habits, and use the interface on mobile/desktop in both themes. Relevant tests and protected preview must pass; review actual tester feedback before expanding scope.

## Phase 2 — Enhanced Habit Tracking

- [ ] **ENH-01 — Custom habit schedules and completion criteria** · **Planned** · P1 · L · depends: MVP-10, MVP-12. Weekday/week-count schedules, dated settings, eligibility and clear criteria. Integration thresholds are tracked separately under INT-02/INT-04.
- [ ] **ENH-02 — Advanced statistics and analytics** · **Planned** · P1 · L · depends: MVP-12, MVP-15, DEC-02. Begin with 7/30-day summaries, individual filters and partial-progress consistency; then expand comparisons/ranges.
- [ ] **ENH-03 — Calendar and historical activity visualizations** · **Planned** · P1 · L · depends: ENH-02. Adjacent habit/quit bars, monthly rings and day breakdowns; distinguish zero, missing, presumed and provisional outcomes. Annual heatmap follows validated simpler views.
- [ ] **ENH-04 — Reminders and notifications** · **Planned** · P2 · L · depends: MVP-05, ENH-01. Explicit opt-in, configured time zone, quiet hours, rate limits and easy disabling; no notification spam.
- [ ] **ENH-05 — Additional themes and customization** · **Planned** · P2 · M · depends: MVP-03, MVP-05. Keep contrast and reduced-motion accessibility consistent across components.
- [ ] **ENH-06 — Habit data export** · **Planned** · P0 · M · depends: MVP-07, MVP-12. Private portable export with dates/settings/provenance; remain available to free users and ship before public launch.
- [ ] **ENH-07 — Habit data import** · **Planned** · P2 · L · depends: ENH-06, MVP-15. Validate input, preview mappings, preserve dates and deduplicate; no silent destructive overwrite.
- [ ] **ENH-08 — Accessibility improvements and wider device coverage** · **Planned** · P1 · M · depends: MVP-14. Real assistive-technology review, 200% zoom, Safari/Firefox and physical mobile testing beyond the current Chrome/axe preview checks.
- [ ] **ENH-09 — Optional streak freezes** · **Deferred** · P2 · L · depends: MVP-12, MVP-15, DEC-08. Duolingo-inspired protection for streak continuity across eligible missed days, after core streak tracking is reliable. A frozen day must remain visibly distinct from a completed day and earn no fabricated habit progress or confirmed abstinence. Preserve actual activity/reset history and distinguish protected continuity from successful-day totals. Decide eligibility, availability, limits and activation rules before implementation; do not consume freezes for integration outages or an unfinished current day. This is later Phase 2 work, not part of the MVP.

**Exit evidence:** historical metrics match authoritative records; schedules/imports do not rewrite past targets; reminders remain optional; export and accessibility checks pass with representative users.

## Phase 3 — Third-Party Integrations

Some foundation work was explicitly requested early; completed helpers remain recorded here without declaring live integrations complete. See [Integrations](docs/engineering/integrations.md) for implementation versus activation gates.

- [x] **INT-01 — Modular provider-adapter foundation** · **Completed** · P1 · M · depends: MVP-01. Server-only adapter contracts, registry defaults off, normalized evidence, credential-encryption helper, safe errors/retry-delay policy and transactional repository interface. Durable storage/workers remain INT-04.
- [x] **INT-02 — Import scoring and deduplication helpers** · **Completed** · P0 · M · depends: MVP-09. Replacement daily totals, positive criteria, provenance/date/zone checks and conservative manual/import overlap, verified with synthetic tests. No habit writeback exists.
- [x] **INT-03 — Integration settings catalog preview** · **Completed** · P1 · M · depends: MVP-02. Seven providers, honest not-connected/never-synced states, accessible mobile/desktop preview and no provider requests. Personal management remains INT-05.
- [ ] **INT-04 — Durable sync infrastructure** · **Blocked** · P0 · XL · depends: MVP-04, MVP-07, MVP-10. Applied RLS schema, encrypted credentials, mappings, leases/generation checks, scheduler, quota/cache state, bounded retries, deduplication, transactional habit projection and genuine SQL isolation/concurrency tests. The third [versioned migration](supabase/migrations/20261219000300_integrations.sql) now defines connection/mapping/summary/run/private queue/envelope storage, and the local SQL suite covers schema authorization/constraints. No SQL assertion ran because sandbox shared memory is blocked; no remote schema is applied, worker grants/commands/repository or scheduler exist. The historical reference SQL is now a pointer.
- [ ] **INT-05 — Connection and automatic synchronization management** · **Planned** · P1 · L · depends: INT-04. OAuth consent/callback/refresh, existing/new habit mapping, custom requirements, Sync Now, actual status/last success, revocation/deletion, provider webhooks and manual fallback without outage-driven resets.
- [x] **INT-06 — WakaTime daily-summary adapter** · **Completed** · P1 · M · depends: INT-01. Official endpoint, explicit date/time zone, minimal coding seconds, validated responses and fixture tests. No live credentials or API calls have been tested.
- [ ] **INT-07 — Live WakaTime integration** · **Blocked** · P1 · L · depends: INT-04, INT-05, OPS-03. First end-to-end slice: consent → owned mapping → sync → visible progress/status → disconnect/delete.
- [ ] **INT-08 — GitHub integration** · **Planned** · P1 · L · depends: INT-04, INT-05, OPS-03, DEC-03. Official API; define contributions versus commits and truthful local-day coverage. UTC contribution cells are not arbitrary local-day totals.
- [ ] **INT-09 — Strava integration** · **Planned** · P1 · L · depends: INT-04, INT-05, OPS-03. Consent scopes, activity paging/update/delete, webhook reconciliation and revocation; validate app access/capacity and data-use requirements.
- [ ] **INT-10 — Fitbit integration** · **Blocked** · P1 · L · depends: INT-04, INT-05, OPS-03. Current research points to Google Health API; verify access, consent, supported steps/activity data, policies and exact API before adopting a legacy Fitbit assumption.
- [ ] **INT-11 — Duolingo integration** · **Blocked** · P2 · L · depends: INT-04, INT-05, DEC-04. No enabled adapter without authorization and reliable lesson/streak data; no passwords or cookies.
- [ ] **INT-12 — LeetCode integration** · **Blocked** · P2 · L · depends: INT-04, INT-05, DEC-04. Terms/authorization gate for unofficial access; do not implement scraping as an assumed permitted API.
- [ ] **INT-13 — Anki via AnkiConnect** · **Planned** · P2 · L · depends: INT-04, INT-05, DEC-05. Optional paired local desktop bridge; Anki/add-on must run locally. Hosted server localhost cannot reach the user's computer. Never expose its port publicly.
- [ ] **INT-14 — External streak provenance** · **Planned** · P1 · M · depends: MVP-12, INT-04. Label provider-reported streaks separately from app-calculated streaks and show freshness/meaning; never silently treat unknown data as failure.

**Exit evidence:** each enabled provider has permitted access and a working owner-isolated vertical slice. Retries do not duplicate progress, disconnect prevents stale-worker writes, and failures preserve prior history. Unsupported providers stay disabled.

## Phase 4 — Monetization and Growth

Advertising, product billing/subscriptions and public launch remain future work. The owner separately approved voluntary repository funding links matching TextFitAI; this does not settle product pricing (DEC-06).

- [ ] **GROW-01 — Non-intrusive advertisements** · **Deferred** · P3 · L · depends: MVP-16, GROW-04, GROW-05, DEC-06. Evaluate consented contextual placements first; no private-activity targeting or interruption of tracking/reset flows.
- [ ] **GROW-02 — Optional premium features** · **Planned** · P2 · L · depends: stable MVP, measured costs, DEC-06. Define a sustainable free/premium boundary; privacy, security, recovery and export remain free.
- [ ] **GROW-03 — Ad-free subscription option** · **Planned** · P2 · L · depends: GROW-02, DEC-06. Included per the latest roadmap request. It conflicts with the earlier no-subscription/one-time Lifetime Premium proposal; settle the model explicitly before payments, trials, entitlements or pricing are implemented.
- [ ] **GROW-04 — Privacy and consent management** · **Planned** · P0 · L · depends: MVP-05, MVP-07, ENH-06. Core privacy applies from MVP, not only monetization. Before public growth: documented retention/deletion, optional provider consent, privacy/terms review, monitoring redaction and approved consent flows for any added third parties.
- [ ] **GROW-05 — Public web release and search engine optimization** · **Planned** · P2 · L · depends: MVP-16, ENH-06, ENH-08, GROW-04, OPS-02. Approved domain/public information pages, metadata and accessibility/performance checks; private dashboards remain private and excluded from indexing. Current preview has noindex metadata.
- [ ] **GROW-06 — Performance and infrastructure scaling** · **Planned** · P1 · L · depends: measured workload, MVP-15, INT-04 when integrations are enabled. Query/index profiling, sync quotas, observability, cost controls and backup/restore evidence. Optimize measured bottlenecks before splitting services.
- [x] **GROW-07 — Repository funding configuration** · **Completed (local configuration)** · P2 · S · depends: none; explicitly requested by the owner. Added [.github/FUNDING.yml](.github/FUNDING.yml) with GitHub Sponsors `srihas115` and Buy Me a Coffee `srihas`, matching [TextFitAI's file](https://github.com/srihas115/TextFitAI/blob/main/.github/FUNDING.yml), plus [README support links](README.md#support-habiting). Evidence: source file fetched and local configuration matched; whitespace/reference checks pass. GitHub display is pending publication to the default branch and enabled Sponsorships; no remote settings, payment accounts, SDKs or dependencies were changed.

**Exit evidence:** owner approves monetization and public availability separately; any future billing is sandbox-tested, explicit and transparent; ads and growth tooling do not expose private behavior. Resolve DEC-06 rather than silently selecting a pricing model.

## Phase 5 — Long-Term Expansion

- [ ] **EXP-01 — Progressive Web App support** · **Planned** · P2 · L · depends: stable MVP, MVP-15. Manifest/icons, installability, standalone layout and safe shell caching; offline writes require explicit queue/conflict/privacy tests before being promised.
- [ ] **EXP-02 — Native iOS and Android applications** · **Planned** · P2 · XL · depends: validated mobile web, MVP-05, MVP-15. React Native/Expo, shared domain/types/API contracts, secure platform storage, native auth and cross-device tests; verify supported SDK/native build requirements.
- [ ] **EXP-03 — Home screen widgets** · **Deferred** · P3 · L · depends: EXP-01 or EXP-02. Define platform support, privacy on shared/locked screens and update budgets first.
- [ ] **EXP-04 — Additional third-party integrations** · **Deferred** · P3 · L · depends: INT-04, INT-05 and validated demand. Reuse provider contracts; verify permission, privacy and reliability individually.
- [ ] **EXP-05 — Optional social and accountability features** · **Deferred** · P3 · XL · depends: stable private tracking, GROW-04, explicit product approval. Decide opt-in sharing, visibility, moderation/blocking and deletion before implementation; existing habits/streaks remain private by default.

**Exit evidence:** each expansion has a separately reviewed scope and real-device/user validation. No native apps, sharing or widgets are started just to fill a future directory structure.

## Blockers and outstanding decisions

| ID     | Status    | Required resolution / effect                                                                                                                                                                                                                                                                                                                           |
| ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| OPS-01 | Blocked   | Existing empty staging Supabase MCP verified read-only (`SELECT 1`, public names/RLS metadata); no remote changes or expanded grants. Managed-auth proof and two synthetic provider identities remain unconfigured; local PostgreSQL SQL tests are sandbox-blocked. Follow [backend setup](docs/operations/backend-setup.md); store secrets privately. |
| OPS-02 | Completed | Main/dev branches and the Hobby project are configured; Production is READY with HTTP 200. Dev Preview is READY and unauthenticated access redirects to Vercel sign-in. See [Deployment](docs/operations/deployment.md).                                                                                                                               |
| OPS-03 | Blocked   | No provider OAuth apps, callback configuration, consented accounts, scopes or secret-management keys have been provisioned for live integrations.                                                                                                                                                                                                      |
| DEC-01 | Open      | Prove the requested password + email-code fresh-login policy and managed recovery/token trust on a viable tier. Choose a supported alternative only with owner input if the candidate fails.                                                                                                                                                           |
| DEC-02 | Open      | Define quit-success denominators and provisional/unknown states before analytics; missing check-in is not confirmed relapse.                                                                                                                                                                                                                           |
| DEC-03 | Open      | Define GitHub metric semantics and complete timestamp/local-day coverage before implementing automatic daily contributions.                                                                                                                                                                                                                            |
| DEC-04 | Blocked   | Establish permitted, authorized Duolingo/LeetCode access before automated requests. No unofficial provider is enabled.                                                                                                                                                                                                                                 |
| DEC-05 | Open      | Define secure local Anki pairing and user-computer-to-backend flow; do not proxy arbitrary localhost/LAN URLs.                                                                                                                                                                                                                                         |
| DEC-06 | Open      | Reconcile the new ad-free subscription option with the earlier one-time/no-subscriptions specification; approve actual pricing, billing model and sustainability before implementation.                                                                                                                                                                |
| DEC-07 | Open      | Explicitly scope any social/accountability sharing, consent and moderation; this extends the original private-only direction.                                                                                                                                                                                                                          |
| DEC-08 | Open      | Agree on streak-freeze eligibility, availability, limits, activation and counting semantics before implementing ENH-09; see the policy questions below.                                                                                                                                                                                                |

### Streak-freeze policy questions (DEC-08)

Before ENH-09 begins, decide eligible habit/streak types, how freezes become available, inventory/consecutive-day limits, automatic versus manual activation, retrospective use, opt-out, and effects on counts/milestones. Confirmed quit resets must never be hidden by a freeze. Define local-midnight/DST/time-zone behavior, corrections and atomic cross-device consumption; retain actual completion percentages and label protected days separately. No purchase, virtual currency or monetization scheme is approved by this feature request.

Other limitations: the reference mockup was inaccessible; full screen-reader/zoom/real-device/Safari/Firefox reviews are outstanding. SQL authorization checks are authored but could not run under sandbox shared-memory restrictions; real provider/PostgREST authorization and live provider correctness remain untested. Tested pure date functions are not an implemented rollover service. Synthetic import tests are not real OAuth/synchronization evidence.

## Future ideas — not yet prioritized

- [ ] **Deferred** · No priority/estimate/dependencies assigned yet: custom habit weights and custom streak milestones.
- [ ] **Deferred** · No priority/estimate/dependencies assigned yet: additional localization/date formats.
- [ ] **Deferred** · No priority/estimate/dependencies assigned yet: calendar integrations, Notion-compatible widgets and specialized import formats.
- [ ] **Deferred** · No priority/estimate/dependencies assigned yet: optional health-platform integrations beyond the approved provider list, subject to explicit consent and policy review.
- [ ] **Deferred** · No priority/estimate/dependencies assigned yet: user-configurable visualizations and deeper improvement comparisons.

These are candidates, not commitments. Promote an idea into a phase only after demand, dependencies, privacy implications and a small validation deliverable are identified.

## Maintenance and phase governance

For every feature implementation, modification, deferral or removal:

1. Update its checkbox/status, priority/complexity/dependencies, evidence and limitations in this file in the same change. Add a genuine issue/PR link when one exists; never invent issue numbers.
2. Update [CHANGELOG.md](CHANGELOG.md) with user-visible changes and notable fixes/breaking changes. Do not create a released version/date/tag for an unreleased build.
3. Update [README](README.md), [architecture](docs/engineering/architecture.md), [integrations](docs/engineering/integrations.md), setup/security/test notes and agent guidance when affected.
4. Mark completed only the exact verified scope; retain named follow-up tasks for incomplete workflows. If work is removed/deferred, record why and the date instead of silently deleting the promise.
5. Close a phase only after relevant automated checks, manual desktop/mobile/theme/accessibility review, protected preview where applicable, known limitations and owner feedback/approval. An entry here does not authorize speculative code, paid services, live billing, ads or public launch.

The five-phase structure supersedes the old numbering. Previously approved foundation work and the explicitly requested integration foundation remain authorized; renumbering does not silently approve all remaining MVP or future work. The former Phase 0 proof/deployment prerequisites now sit in Phase 1; see the historical [foundation approval](docs/archive/phase-0-plan.md). The original longer specification remains historical requirements context, with this roadmap governing current phase organization and open decisions.

## Recent roadmap changes

- 2026-12-19: owner requested TextFitAI's repository funding setup. Added matching GitHub Sponsors/Buy Me a Coffee configuration and README links locally; live GitHub display remains unverified until publication.
- 2026-12-19: organized docs and test configs, removed duplicate pointers, repaired moved-file references and checked dependency/peer/Node compatibility from the existing lockfile without installing or upgrading packages. Runtime checks remain blocked by absent dependencies.

- 2026-12-19: owner authorized version-controlled required tables/RLS and tests only, with no remote application, secret/record retrieval, OAuth grant changes, software installs, new credentials, access expansion or paid services. Added migrations, fail-closed trust and a disposable SQL suite; local PostgreSQL initialization is sandbox-blocked.

- 2026-12-19: updated README deployment links and branch workflow after owner-requested deletion of the fully merged `chore/rename-habiting` branch. No application feature or deployment configuration changed.

- 2026-12-19: inspected TextFitAI and prepared a main/official + dev/Preview deployment plan, preserving `chore/rename-habiting`; owner approved public main/protected dev on free services only; main/dev branches and Production are configured, with both deployments READY and public-route/dev-protection checks verified.

- 2026-12-19: deferred optional streak freezes to Phase 2 (ENH-09), with policy decisions under DEC-08. No freeze behavior implemented.
- 2026-12-19: adopted the owner's five phases, preserved completed foundation/helper scope, exposed live-backend/provider blockers, and recorded subscription/social decisions without implementing them.
- 2026-12-19: renamed the app/source repository to `habiting`; published existing code through [PR #1](https://github.com/srihas115/habiting/pull/1).
- 2026-12-19: added integration architecture, catalog and fixture-tested WakaTime adapter; live integrations remain disabled.
