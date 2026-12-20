# Testing strategy and manual checklists

Latest recorded application evidence: **61 unit tests and 15 browser tests**, plus format/lint/typecheck/production build, as recorded in the integration/rename sections below. No application checks were rerun for the documentation-only roadmap reorganization. Current phases: [ROADMAP.md](../ROADMAP.md).

Historical foundation evidence (2026-12-19): approved Phase 0 foundation implemented. Local production build, strict typecheck and lint pass; **31 Vitest tests and 11 Playwright tests pass**. Browser checks used installed Chrome on macOS against the real local production server, at 320/390/768/1440px in light and dark system modes. Each responsive case runs axe; no violations remain. Theme selection/reload/system-change behavior, reduced motion, keyboard skip navigation, section navigation, and 404 recovery also pass. Desktop light and mobile dark screenshots were visually inspected.

These are foundation checks, not evidence of authentication, RLS, tracking persistence, synchronization or actual iOS/Android behavior. Those features do not exist yet. The renamed source branch has now been pushed; hosted GitHub Actions is tracked separately from the local results below. The initial main foundation deployment is READY and public HTTP 200; the Git-sourced dev Preview is READY and its stable alias redirects unauthenticated requests to Vercel sign-in. See [deployment evidence](DEPLOYMENT.md). Live auth proof requires isolated development resources; see [backend setup](backend-setup.md).

Run `npm run check` for local validation. Build once, then run `npm run test:e2e` with installed Playwright Chromium, or `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` with installed Chrome. Playwright manages its own server on loopback port 3000; keep that port free. Screenshots and reports are generated under ignored `test-results/` and `playwright-report/`. No credentials are used.

The first restricted-sandbox build failed because Turbopack could not bind its internal worker port. The same production build succeeded with local process/port permissions; no application workaround was necessary. The first browser run found a completion-mark ARIA misuse and a brand accessible-name mismatch; both were fixed before the passing run.

## Foundation automation

Add Vitest for pure functions; React Testing Library for meaningful interactions; Playwright for workflows at desktop/mobile sizes. CI runs lockfile install, format/lint/typecheck, unit tests and build. Add SQL tests (for example pgTAP through Supabase CLI) when the database begins. Provider-dependent checks require dedicated synthetic accounts and nonproduction configuration.

## Scoring tests

| Input / action                                     | Expected result                                                                               |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| No eligible habits                                 | null score and empty state, no NaN/division by zero                                           |
| Boolean false / true                               | 0% / 100%; reversible                                                                         |
| Counter 1/3                                        | underlying fraction 1/3, display 33.33%                                                       |
| Water 2/3, reading 9/10, gym 1, meditation 0       | 64.166666…%, display 64.17%; one fully completed goal                                         |
| Increment reading to 10                            | 66.666666…%, display 66.67%; delta 2.5 percentage points; two completed goals                 |
| Decrement reading back to 9                        | original fraction and completed count restored                                                |
| Count below zero / above target                    | pure fraction clamps; command prevents invalid persistence                                    |
| Zero/negative/nonfinite target or noninteger count | validation rejects, never divides invalid values                                              |
| All complete / partial mixtures                    | score always in [0,100] and equals mean fractions                                             |
| Repeated increments/decrements                     | recompute from counts, no accumulated rounding drift                                          |
| Target changes 10 → 20 tomorrow                    | yesterday's 8/10 stays 80%, even on a date without a progress row the correct target is known |
| Created midmonth / archive gap / restore           | only active dates contribute; no precreation or archived zeros                                |
| Daily fractions .8,1,.9                            | consistency .9                                                                                |
| One absent category                                | combined score uses available category, not half its value                                    |

Use close-to comparisons for floating values and exact count/date assertions. Add properties: monotonicity within bounds, order independence, equal habit weighting, increment contribution `100/(target*N)`, and reversible progress. Freeze clock and explicitly pass a zone for date tests.

## Dates and streaks

Test Chicago/New York/Kolkata and a date-line crossing; local midnight while open, background-tab resume, reopening next day, offline overnight, spring/fall DST and leap day. Calendar arithmetic must not divide elapsed milliseconds by 24 hours. Zone changes retain historical date/zone/settings and reuse records on revisited dates. Stale-date requests receive a clear conflict result.

MVP quit/history tests: automatic start at zero, calendar boundary advancement, future-start rejection, manual first/duplicate check-in, yesterday success with today pending, complete missed day, correction, multi-reset date, preserved best/milestones, archive/restore, and dated mode changes. Unknown data never becomes confirmed relapse. Reset periods and achievements must survive a new run.

## Auth, database and sync

Run the [auth proof checklist](authentication.md) against the real configured provider, including managed recovery and linking. Mocks do not prove authentication viability.

Use users A/B plus anonymous/incomplete sessions to test every private table/view/RPC and attachment path. A cannot select, insert, update or delete B's data, forge B's parent IDs, change immutable identity fields, or see B's aggregates. Validate the default denial and grants independently of UI.

With two simultaneous sessions at count 1 and target 3, distinct +1 requests result in 3. Retrying either request ID changes nothing. At target, extra increments stay bounded; decrements still work. Test conflicting checkbox versions, simultaneous target/archive operations, duplicate check-in transactions, stale optimistic responses, failed writes, uncertain network results, focus/reconnect refetch and expired-session retries. Inspect actual DB state, not only visible text.

## Foundation review checklist

- [x] Clean lockfile install, baseline tests and production build pass; README commands documented.
- [x] Welcome page renders at 320/390/768/1440px in light/dark/system; pre-hydration theme script provided by next-themes.
- [x] Tabler icon style/semantic tokens visually reviewed; name centralized in brand config.
- [x] Keyboard skip link, section navigation and reduced-motion checks pass; full screen-reader and manual 200% zoom review remains open.
- [x] Missing backend values are unnecessary; invalid consumed configuration fails with field names only (unit tested).
- [ ] Inspect client build for privileged credentials; staging uses separate projects.
- [ ] Record protected preview URL and real auth-probe results; review with owner.

## Habit-tracking manual acceptance (MVP; pending scoped implementation)

- [ ] At 320/390/768/1440px, logging is reachable without overflow or hidden controls.
- [ ] Each increment changes both individual and overall fractional progress immediately.
- [ ] Minus at zero and plus at target are disabled; completion can be corrected.
- [ ] Create/edit/archive/restore and long names behave under the approved date policy.
- [ ] No habits, loading, validation failure and persistence failure have useful states.
- [ ] Local-only persistence is clearly disclosed; no false cloud/sync claim.
- [ ] Keyboard and screen-reader labels describe controls and progress; color is not the only cue.
- [ ] Light/dark/system, contrast, reduced motion and sound-off default pass.
- [ ] Repeated toggling cannot repeatedly trigger celebrations; interaction never waits for animation.

Later-phase checklists add private alpha onboarding, two-device sync/rollover, quit semantics, analytics source comparison, export/deletion, PWA offline/cache reconciliation, and test-mode payments only when scoped. Record date, environment, browser/device, observed result and issue IDs with each phase review.

## Remaining foundation review limits

Keyboard navigation and reduced-motion behavior have browser checks; full assistive-technology review and manual 200% browser zoom remain to be performed. Automated axe checks do not replace a screen-reader audit. Real phone/tablet hardware, Safari and Firefox have not been tested. Environment code uses only explicit public branding; no privileged credentials were configured. The development server started successfully and returned HTTP 200 at http://127.0.0.1:3000. Authentication and a complete owner-isolated private alpha remain Phase 1 MVP prerequisites; the roadmap organization itself adds no implementation authorization.

## Integration foundation evidence (2026-12-19)

The suite now has **61 passing unit tests and 15 passing browser tests**. New synthetic tests cover explicit WakaTime date/zone requests, wrong-date/wrong-zone/empty/negative payload rejection, missing data versus explicit zero semantics, private-field minimization, server request settings, error redaction, ownership-before-credential access, retry delays, generation/lease contract behavior, deduplicated replacement totals, mapping thresholds, manual overlap, rollout flags, and credential encryption round-trip/rotation. The production build, lint and strict typecheck pass. Server-only markers remain active in the application; the Node test runner resolves their official empty server entry so pure server logic can be tested without an RSC runtime.

Four added browser cases exercise navigation from the homepage to the integration catalog at 390/1440px in both themes, all seven provider records, honest not-connected states, absence of fake connect/sync controls, no third-party network calls, and axe accessibility checks. Desktop light and mobile dark screenshots were inspected. Generated screenshots/reports stay ignored.

Not tested or implemented: live provider credentials/API responses, managed OAuth/callbacks, applied PostgreSQL RLS/migrations, actual transactional repository, durable queue, scheduler, webhooks, revocation/deletion or habit writeback. The SQL in docs/integrations is a design reference with prerequisites, not an applied migration. These remain explicit activation gates. Do not infer database isolation or successful personal sync from mock-repository tests.

Manual integration review:

- [x] Open Settings → Integrations from the welcome page on mobile/desktop.
- [x] Verify all seven providers show no connection and no last-success timestamp.
- [x] Check light/dark appearance, no horizontal overflow and accessible labels.
- [x] Verify no provider calls occur merely by opening the page.
- [ ] Before live activation, run the OAuth + real repository + mapping + sync + failure + disconnect/delete vertical slice with two consented test users.

## Rename validation (2026-12-19)

Renamed the app/package/repository to lowercase `habiting`, updated maintained product documents and browser selectors, and preserved the external reference mockup URL. `npm run check` and all 15 browser tests pass, including 61 unit tests. The remote main README also uses the new name; the full application source is published on `chore/rename-habiting` for review. No live provider credentials exist; the encryption namespace change has no stored integration data to migrate.
