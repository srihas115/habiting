# Historical Phase 0 foundation plan

Current phase organization and status: [ROADMAP.md](../../ROADMAP.md). This file preserves the initial plan and approval; Phase 0–10 numbers below are historical, not current execution order. Do not infer new scope approvals from renumbering.

Prepared 2026-12-19. Status: stack and first foundation deliverable approved; local foundation implemented; live authentication proof and protected preview pending. No later phase is approved by this document.

## Owner approval

On 2026-12-19 the owner replied "yea go ahead" to the proposed stack and first foundation deliverable, with the next-day target/archive policy flagged in the approved request. Proceed within Phase 0; do not request the same approval again. No later phase, paid service or public launch is approved.

## Product understanding

habiting should let someone record a small action in seconds, see proportional credit immediately, and leave. Positive habits and quitting remain separate experiences under Habits, Quit, Progress, and Profile. A setback preserves previous effort. Privacy, export, and account recovery remain core protections for every user. Daily percentages count partial achievements; fully completed goal counts are a separate metric. Mobile web is a first-class interface, followed by PWA and eventually Expo clients on the same backend.

## Reference inspection

The current repository already exists, has an initial commit, and points to the independent `srihas115/habiting` GitHub remote. Reuse it rather than creating a duplicate.

Read-only inspection of [daily-streak-counter](https://github.com/srihas115/daily-streak-counter), default branch commit `fc0356b35b95edf90538080dd4dd4cab4ac676fe`, covered its README, repository tree, `src/lib/streaks.ts`, `src/app/[streak]/actions.ts`, and `supabase/schema.sql`.

Useful ideas: IANA zones, explicit local dates, calendar-date arithmetic, pending-today handling, personal best dates, and deterministic milestone selection. The reference preserves yesterday's streak while today's check-in is pending and resets after a complete missed date. habiting should retain these semantics through event-derived history.

The reference is a shareable personal deployment with a site-wide password, slug-based streak records, and server service-role access. habiting requires private routes, managed individual identities, ownership policies, transactional updates, and full history. Its read/modify/upsert counter pattern is unsuitable for concurrent device updates. Do not copy its password/session infrastructure or public streak model. No source files in the reference repository were changed.

The [interactive mockup](https://momentum-habits-srihas.sleek-duck-5426.chatgpt.site) could not be retrieved by web access; the browser access host was unavailable. Visual and interaction fidelity remains unverified. Written requirements supply green habit/purple quit accents, desktop sidebar, mobile bottom navigation, calming surfaces, and minimal decoration. Revisit the mockup before the Phase 1 interface review.

## Simplest viable architecture

One Next.js application with UI, server API, provider-managed authentication, and Supabase PostgreSQL. Keep scoring/date functions independent of React. Use a small repository layer, shared validation, and SQL transactions for mutations. Use CSS transitions first; add animation/chart dependencies only when needed. No microservices, native placeholder apps, payment dependencies, or monorepo tooling yet. See [architecture](../engineering/architecture.md).

Descope is the provisional authentication recommendation because its managed flows can compose password and email verification. Selection depends on proving every-fresh-login enforcement, recovery, secure linking, and Supabase token compatibility on the actual available tier. Supabase Auth is a simpler fallback if the owner accepts a supported different second factor. See [evaluation](../engineering/authentication.md).

## Decisions for owner review

| Decision               | Recommended default                                                                              | Why it needs review                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Stack                  | Single Next.js app + Supabase; evaluate Descope first                                            | Stack review is a Phase 0 exit requirement                                        |
| Email-code requirement | Required after password on each fresh login, including known devices; refreshes remain signed in | Define whether existing-session reuse is acceptable; no fallback without approval |
| Auth fallback          | If Descope fails the proof, choose a supported flow/provider together                            | Do not silently substitute device trust, passwordless OTP, or client-only gating  |
| Target/type edits      | New target/type/unit effective next local date; name/icon changes immediate                      | Keeps today's denominator stable and past targets immutable                       |
| Archive/restore        | Take effect next local date; preserve today; restore starts a new active interval                | Avoid retrospective score changes; confirm this product policy                    |
| Time-zone change       | Effective immediately for new actions; retain dated history and audit change                     | Travel can revisit a date; reuse its existing record rather than duplicating      |
| Quit day count         | Local calendar boundaries since start; label partial current day provisional                     | Midnight crossings differ from elapsed 24-hour periods                            |
| Historical corrections | MVP edits today only; later corrections explicit and auditable                                   | Avoid an unplanned backfill feature and ambiguous streak recalculation            |
| Infrastructure         | Free resources only for initial proof; request approval for paid tiers                           | Email delivery, custom domains, and auth integration may have tier limits         |

Integer counters are proposed initially. Fractional amounts, backdating, advanced schedules, and custom weights wait for demand. Default zone is suggested from the browser and confirmed by the user, rather than changing automatically while traveling.

Quit metrics need a precise denominator before Phase 4: propose completed eligible dates for confirmed summaries, with current-day provisional progress separately labeled. Missed check-ins are unknown outcomes, not relapses. Show confirmed, presumed, unknown, and reset counts beside any aggregate. Confirm the quit success percentage policy before implementing it.

## First independently testable deliverable

A foundation PR with a locally running Next.js welcome page, centralized brand configuration and semantic light/dark tokens, strict TypeScript, lint/format commands, CI, and a pure scoring module with the four-habit regression tests. This is foundation verification, not a habit dashboard. No local tracking data or private data are required. Then run a separate authentication proof using synthetic accounts and an owner-controlled free provider project.

Acceptance: clean install and production build pass; baseline scoring tests pass; the welcome page renders at 390px and 1440px in light/dark/system and reduced-motion modes; environment validation fails clearly on invalid configuration; no secrets reach the browser. Record a protected preview and the auth proof results before closing Phase 0. See [testing](../engineering/testing.md).

## Review boundary

The proposed stack, foundation deliverable and next-day target/archive policy are approved. Phase 0 remains open until the live auth proof and baseline checks pass. Phase 1 needs a separate explicit approval after that evidence is reviewed. No public launch, paid services, monetization, or native app work is included.
