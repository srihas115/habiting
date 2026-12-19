# Prioritized backlog and approval gates

Current phase: **0, foundation approved and implemented locally**. Owner approval was received on 2026-12-19 ("yea go ahead"), including the flagged next-day target/archive policy. The welcome page, theme system, configuration, scoring/date functions, tests and CI are implemented. Provider proof and protected preview are pending. No phase has passed its exit gate.

## Phase 0 tasks, in order

| ID   | Priority / dependency | Small deliverable and acceptance                                                         | Status                                         |
| ---- | --------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 0.1  | P0                    | Preserve full spec; inspect clean repo and read-only reference                           | Done                                           |
| 0.2  | P0                    | Propose architecture, schema, auth options, cost envelope and test strategy              | Approved direction; auth selection provisional |
| 0.3  | P0                    | Choose minimalist design and icons; record concrete guidance                             | Done: Linear adaptation + Tabler               |
| 0.4  | P0; 0.2               | Owner reviews stack, scoring/date policies and first deliverable                         | Approved 2026-12-19                            |
| 0.5  | P0; 0.4               | Scaffold one Next.js app; pin stable compatible packages/runtime and lockfile            | Done: pinned app and lockfile                  |
| 0.6  | P0; 0.5               | Strict TS, lint, formatting, env validation, scripts, ignore rules and CI                | Done: local checks and CI configuration        |
| 0.7  | P0; 0.5               | Pure scoring/date module; exact example, bounds, empty-state tests pass                  | Done: unit tests pass                          |
| 0.8  | P0; 0.5               | Welcome page, semantic theme tokens and brand config; responsive smoke checks            | Done: browser checks pass                      |
| 0.9  | P0; 0.4               | Establish free auth/project access; managed flow proof with synthetic users              | Pending; credentials/configuration needed      |
| 0.10 | P0; 0.9               | Prove Supabase token trust, opaque subject mapping, full-flow RLS and two-user isolation | Pending                                        |
| 0.11 | P1; 0.6–0.10          | Protected foundation preview, clean build/test results, setup docs, manual evidence      | Partial: local checks pass; preview blocked    |
| 0.12 | P0; 0.11              | Owner accepts Phase 0 evidence and explicitly approves Phase 1                           | Not requested yet                              |

First implementation PR: 0.5–0.8, a runnable foundation with tested scoring but no habit-tracking feature UI. Auth spike is a separate reviewable result. If the auth candidate fails, close the spike with findings and get a supported alternative decision before adopting a provider.

## Phase 1 sequence (requires separate approval)

1. Desktop/mobile shell and four destinations; explicitly label unavailable sections.
2. Local prototype adapter with a clear unsynced-data notice and honest empty state.
3. Boolean habit and correction flow; then integer counter with bounds.
4. Shared proportional score and smooth bar feedback; test the four-habit example through the UI.
5. Create/edit validation; dated target/type settings; archive/restore intervals.
6. Light/dark/system, keyboard/touch labels, reduced motion, one-celebration-per-date guard.
7. Preview, desktop/mobile manual review, owner feedback and Phase 1 acceptance.

## Later phases (not authorized by this plan)

| Phase | Scope                                                                                                                                              | Exit evidence                                                                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 2     | Managed Google/password/verification/code/recovery, private DB migrations/RLS, date rollover, editable starter onboarding, prefs, sync, bug report | Two-user isolation; no lost/duplicate concurrent writes; 3–5 consenting alpha testers; cross-device and midnight tests |
| 3     | Automatic/manual quit modes, resets, history, optional notes, milestones                                                                           | Pending/missed/reset semantics, retained bests/achievements, duplicate prevention, tester understanding                |
| 4     | 7/30-day analytics, adjacent bars, monthly rings, day details, individual filters; broader ranges later                                            | Metrics match dated truth, partial credit preserved, unknown/provisional labels clear                                  |
| 5     | 10–20-person closed beta; reliability, export/deletion, accessibility, feedback-led improvements                                                   | No critical privacy/data loss issues; independent tester use; owner acceptance                                         |
| 6     | PWA installation, safe caching, touch refinement, queued writes/reconciliation, optional reminders                                                 | Real-device installation/offline/privacy tests pass                                                                    |
| 7     | Approved public domain/release, verified email, privacy/terms, monitoring, backups/recovery, support                                               | Explicit launch approval; isolation/accessibility/security and restore evidence                                        |
| 8     | Expo native apps; extract shared logic/contracts; secure storage, native haptics and sync                                                          | Web/native same accounts; real native beta feedback and sync evidence                                                  |
| 9     | Sustainable one-time Premium, seven-day no-card trial, verified payment/entitlement history; ads only if approved                                  | Test-mode webhook/refund/idempotency validation; separate live billing/ads approval                                    |
| 10    | User-led enhancements such as schedules/weights/themes/widgets/imports                                                                             | Individual scoped validation; no blanket feature commitment                                                            |

Every phase must include working implementation, relevant automated checks, preview where appropriate, manual desktop/mobile/light/dark checklist, known limitations, feedback evidence, and explicit owner approval before advancing. Testers are not invited or contacted without instruction.

## Current blockers and limitations

Mockup inspection remains unavailable. Auth flows and integration are researched but unproven; no credentials/project were provided. The application runs locally; see docs/testing.md for checks. No hosted preview was created because the connected Vercel account returned no available teams. Owner policy choices are listed in [the proposal](phase-0-plan.md). Additional supplied tool/3D repositories are recorded in [DESIGN.md](../DESIGN.md); none were installed or adopted as new scope.

## Owner-requested third-party integrations (2026-12-19)

New explicit scope: design an extensible integration system now and implement providers incrementally. This does not approve paid accounts, general progression through all phases or public activation.

- Done: seven-provider settings catalog; safe defaults/off gates; normalized evidence/criteria; WakaTime server adapter; sync/repository contracts; retry classification/delay; credential encryption helper; automated synthetic tests.
- Designed, not deployed: private Supabase tables/RLS, queue/leases, mapping versions, OAuth lifecycle, cache/quota controls, webhook reconciliation, revocation/data deletion. See [integration architecture](integrations/architecture.md).
- Prerequisites: live managed-auth proof, owned habit storage, executable/reviewed migrations and real SQL isolation tests. No personal connect/sync controls are exposed before these exist.
- Next vertical slice: OAuth WakaTime connection → owned habit mapping → durable sync → real status/last success → Sync Now → disconnect/delete, then GitHub with correct local-day semantics, Strava, Fitbit/Google Health. Existing GitHub login never automatically grants activity-import consent.
- Experimental gates: Duolingo/LeetCode disabled without authorization; Anki is optional and local-only. No unsupported provider adapters or password/cookie collection.

## Project rename (2026-12-19)

The owner renamed the project and source repository to lowercase `habiting`. GitHub repository: https://github.com/srihas115/habiting. Brand defaults, package/lockfile, UI copy, theme-storage namespace, integration credential namespace, tests and maintained documentation use the new name. No live integration credentials have been provisioned, so no encrypted data needs migration. The external mockup still uses its original URL; it is reference material, not the current project name. The product specification's name and sample directory were updated by this explicit request; the original attachment remains outside the repository.
