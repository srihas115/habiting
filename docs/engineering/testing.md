# Testing strategy and manual checklists

## Shared gym logos (2026-12-25)

Added 30 bundled gym/studio marks, including Planet Fitness, to the same web habit/quit icon catalog as restaurants. The existing asset unit test now validates all 96 PNG files and checks brand IDs for duplicates and allowlist/rendering coverage. Local formatting, ESLint, strict TypeScript, all 182 unit tests and the webpack production build pass. The default Turbopack build was not retried after the prior documented stall.

`PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- tests/e2e/habit-icons.spec.ts tests/e2e/restaurant-icons.spec.ts tests/e2e/gym-icons.spec.ts` passes all eight cases. Gym tests load all 30 local images, compare both editor lists, search Planet Fitness and a bodybuilding alias, and preserve Planet Fitness habit and Gold's Gym quit selections across reloads. Mobile dark and desktop light picker bounds and axe checks pass; screenshots were reviewed. Bundled brand marks use the centrally defined light `--brand-surface` backdrop so dark logos remain visible in dark mode. Existing restaurant checks cover both themes at both widths. Cloud transport is mocked, and native apps, real devices, hosted deployment and the full browser suite were not verified. The two previously documented broader quit-test failures remain outside this change.

## Shared restaurant icons (2026-12-25)

The shared web habit/quit picker now offers 68 restaurant brands and a generic Restaurant icon. Local formatting, ESLint, strict TypeScript, all 182 unit tests and `npm run build -- --webpack` pass. The default Turbopack build stalled during compilation and was stopped; it is not claimed as passing. No new package, remote database operation or native build was required.

With installed Chrome, `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- tests/e2e/habit-icons.spec.ts tests/e2e/restaurant-icons.spec.ts` passes all six cases. The new cases compare every emoji and icon choice between both editors, load all 66 bundled PNGs, search restaurant emoji/brand aliases/coffee, save the generic icon and brand IDs, and check reload persistence. At 320px and 1440px in light and dark themes, picker bounds and 44px category targets pass, axe finds no violations, and screenshots were visually reviewed. At 320px the header actions wrap and category shortcuts scroll horizontally. Browser cloud transport is mocked; this does not prove hosted persistence or real-device/native behavior.

An additional run including `tests/e2e/quit.spec.ts` passed nine of eleven cases. Two existing expectations fail in unchanged quit/calendar code: the automatic-quit test expects the old “11 of 14 days to the next milestone” text rather than the current percentage/week label; the Progress test expects selectable dates before the newly created account's start date. Those tests and their product behavior were not modified for the icon addition. The complete browser suite and hosted deployment were not verified in this change.

Latest hosted evidence (2026-12-20, `99e2bff`): **64 unit tests, 609 SQL assertions and 15 browser tests**, plus format/lint/typecheck/production build, all pass in [CI run 50651294765](https://github.com/srihas115/habiting/actions/runs/50651294765). Vercel feature Preview is READY and unauthenticated requests redirect to sign-in. Earlier local execution limits below are historical and remain local constraints. Current phases: [ROADMAP.md](../../ROADMAP.md).

Historical foundation evidence (2026-12-19): approved Phase 0 foundation implemented. Local production build, strict typecheck and lint pass; **31 Vitest tests and 11 Playwright tests pass**. Browser checks used installed Chrome on macOS against the real local production server, at 320/390/768/1440px in light and dark system modes. Each responsive case runs axe; no violations remain. Theme selection/reload/system-change behavior, reduced motion, keyboard skip navigation, section navigation, and 404 recovery also pass. Desktop light and mobile dark screenshots were visually inspected.

These historical foundation checks did not establish authentication, RLS, tracking persistence, synchronization or actual iOS/Android behavior. The older local tracker has historical evidence below; the current account-local/cloud-preparation evidence is recorded at the end. Hosted cloud activation remains pending. The renamed source branch has now been pushed; hosted GitHub Actions is tracked separately from the local results below. The initial main foundation deployment is READY and public HTTP 200; the Git-sourced dev Preview is READY and its stable alias redirects unauthenticated requests to Vercel sign-in. See [deployment evidence](../operations/deployment.md). Live auth proof requires isolated development resources; see [backend setup](../operations/backend-setup.md).

Run `npm run check` for local validation. Build once, then run `npm run test:e2e` with installed Playwright Chromium, or `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` with installed Chrome. Playwright manages its own server on loopback port 3000; keep that port free. Screenshots and reports are generated under ignored `test-results/` and `playwright-report/`. No credentials are used.

The first restricted-sandbox build failed because Turbopack could not bind its internal worker port. The same production build succeeded with local process/port permissions; no application workaround was necessary. The first browser run found a completion-mark ARIA misuse and a brand accessible-name mismatch; both were fixed before the passing run.

## Foundation automation

Add Vitest for pure functions; React Testing Library for meaningful interactions; Playwright for workflows at desktop/mobile sizes. CI runs lockfile install, format/lint/typecheck, unit tests and build. Run `npm run test:db` for the new plain SQL migration/RLS suite using installed PostgreSQL tools; see [database prerequisites and limitations](../operations/database.md). Provider-dependent checks require dedicated synthetic accounts and nonproduction configuration.

## Scoring tests

| Input / action                                     | Expected result                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| No eligible habits                                 | null score and empty state, no NaN/division by zero                                              |
| Boolean false / true                               | 0% / 100%; reversible                                                                            |
| Counter 1/3                                        | underlying fraction 1/3, display 33.33%                                                          |
| Water 2/3, reading 9/10, gym 1, meditation 0       | 64.166666…%, display 64.17%; one fully completed goal                                            |
| Increment reading to 10                            | 66.666666…%, display 66.67%; delta 2.5 percentage points; two completed goals                    |
| Decrement reading back to 9                        | original fraction and completed count restored                                                   |
| Count below zero / above target                    | pure fraction clamps; command prevents invalid persistence                                       |
| Zero/negative/nonfinite target or noninteger count | validation rejects, never divides invalid values                                                 |
| All complete / partial mixtures                    | score always in [0,100] and equals mean fractions                                                |
| Repeated increments/decrements                     | recompute from counts, no accumulated rounding drift                                             |
| Target changes 10 → 20 tomorrow                    | yesterday's 8/10 stays 80%, even on a date without a progress row the correct target is known    |
| Checkbox → counter of 3 from today                 | today's check becomes 1/3; yesterday's checked day stays 100%; a lower target caps today's count |
| Created midmonth / archive gap / restore           | only active dates contribute; no precreation or archived zeros                                   |
| Daily fractions .8,1,.9                            | consistency .9                                                                                   |
| One absent category                                | combined score uses available category, not half its value                                       |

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

Not tested or implemented: live provider credentials/API responses, managed OAuth/callbacks, applied PostgreSQL RLS/migrations, actual transactional repository, durable queue, scheduler, webhooks, revocation/deletion or habit writeback. Storage SQL is now versioned in `supabase/migrations` with a synthetic local suite, but no migration is remotely applied. The obsolete design SQL pointer has been removed. These remain explicit activation gates. Do not infer database isolation or successful personal sync from mock-repository tests.

Manual integration review:

- [x] Open Settings → Integrations from the welcome page on mobile/desktop.
- [x] Verify all seven providers show no connection and no last-success timestamp.
- [x] Check light/dark appearance, no horizontal overflow and accessible labels.
- [x] Verify no provider calls occur merely by opening the page.
- [ ] Before live activation, run the OAuth + real repository + mapping + sync + failure + disconnect/delete vertical slice with two consented test users.

## Rename validation (2026-12-19)

Renamed the app/package/repository to lowercase `habiting`, updated maintained product documents and browser selectors, and preserved the external reference mockup URL. `npm run check` and all 15 browser tests pass, including 61 unit tests. The remote main README also uses the new name; the full application source is published on `chore/rename-habiting` for review. No live provider credentials exist; the encryption namespace change has no stored integration data to migrate.

## Database migration evidence (2026-12-19)

Three versioned migrations and a plain SQL assertion suite now cover all 17 public and three private tables. `npm run test:db` uses only installed PostgreSQL tools and a temporary Unix-socket cluster; no remote target, credentials or download is accepted. Tests cover both owners, role/assurance/expiry/environment denial, restricted writes/private storage, same-owner parent constraints, temporal exclusion, snapshot/target bounds, uniqueness, archive gaps and deletion cascades. See [the exact scope and staging instructions](../operations/database.md).

Execution attempted with installed PostgreSQL 18.4: `initdb` failed at `shmget` with `Operation not permitted`; explicitly selecting mmap did not remove that requirement. **No migration or SQL assertion executed.** No sandbox access expansion, package install, remote query/change, secret retrieval or credential creation was attempted. The suite must pass in an environment already permitting local PostgreSQL shared memory before staging application. Real JWT signatures/provider assurance, PostgREST behavior, atomic mutation/worker commands and concurrency remain separate tests; there are no such commands/views exposed by this change.

`npm run check` also stopped immediately at `prettier: command not found`: this checkout has no installed application dependencies. No install/download was attempted, so format/lint/typecheck/unit/build checks did not execute. `node --check scripts/test-database.mjs` and `git diff --check` pass. Prior application test totals above remain historical evidence, not results from this change.

## Repository organization verification (2026-12-19)

Vitest and Playwright configuration now live at `tests/vitest.config.ts` and `tests/playwright.config.ts`; npm scripts explicitly select them. Vitest keeps the repository root and the existing `server-only` test alias. Playwright keeps `tests/e2e`, the repository-root server working directory, `test-results` and `playwright-report`. These paths follow the tools' documented [custom Vitest config](https://vitest.dev/config/) and [Playwright configuration](https://playwright.dev/docs/test-configuration) support.

Dependency-free configuration inspection, using identity stubs for runner imports, found the same five unit-test files and two browser-test files and verified aliases, server cwd, output/report directories and npm config paths. This checks relocation paths only; it does not load the real runners or execute tests. All local Markdown links resolve, and script syntax/whitespace checks pass. A source/config import scan also checked 87 references across 33 files: local imports resolve and every external package import is declared.

An offline audit using the already installed npm semver utility found the manifest and lockfile aligned across all 317 locked packages, 340 required dependency edges and 69 peer requirements. All applicable package Node engines accept the pinned Node 24.22.0 on this Mac. Optional packages for other OS/CPU combinations were excluded from that host-engine check; no version upgrade, lockfile regeneration or software installation was needed. Package availability/security updates and actual installed-package behavior were not audited.

Application dependencies are still absent from this checkout. `npm run check` stops at missing Prettier, and `npm test` stops at missing Vitest. No format/lint/typecheck/unit/browser/build pass is claimed for this reorganization. The SQL initialization restriction recorded above also remains. The owner's no-install/download instruction is still in force; installing dependencies requires a later change to that instruction.

## PR #3 verification repairs (2026-12-20)

[CI run 50576009203](https://github.com/srihas115/habiting/actions/runs/50576009203) passed formatting and stopped at ESLint `no-regex-spaces` in the SQL runner; it did not reach the SQL tests. The failed Vercel deployment `dpl_9azJZjeGFwUmxFkm3y73k7oY4A3W` stopped while loading Next config with `Invalid environment configuration: APP_ORIGIN`. Its branch did not receive the `dev`-scoped explicit origin.

The runner now matches notice whitespace without literal double spaces. Three new environment tests cover exact staging-preview origin inference, explicit-origin precedence, production/non-Vercel enforcement, invalid host rejection and error redaction. Hosted reruns on `99e2bff` now pass: [CI](https://github.com/srihas115/habiting/actions/runs/50651294765) reports 64 unit tests, 609 SQL assertions and 15 browser tests, plus formatting, lint, strict types and production build. All three migrations were applied only to the disposable CI database; no staging migration was applied. No software installation or secrets retrieval is needed for these code fixes; local runtime checks remain unavailable until the owner's no-install instruction changes.

The feature Preview for `99e2bff`, `dpl_6ygpk8FmkmigntZYTr8x799ey1Ky`, reached READY. A HEAD request to `https://habiting-rdfz5fbjq-srihas115-projects.vercel.app` without credentials returned HTTP 302 with redirect host `vercel.com`. No protection bypass or application-record retrieval was used. Real provider tokens, PostgREST boundaries, application mutation/worker commands and their concurrency remain outside this storage test evidence.

## Browser-local daily tracker (2026-12-21)

The owner approved installing only this repository's existing locked dependencies. `npm ci` completed without a manifest/lockfile change or version upgrade. Local formatting, lint, strict TypeScript, production build and **79 unit tests** pass. **27 Playwright tests** pass against the built production server using already installed Chrome; no browser/software download, credential creation or service access change was needed.

The 15 new model/store tests cover proportional scoring (including 64.1666… → 66.6666…), bounds and reversible corrections, checkbox version conflicts, tomorrow-effective settings, archive gaps/restores, stale midnight requests, historical snapshots, DST date arithmetic, backup rejection and fresh-read/quota/corruption behavior. The 12 new browser cases cover homepage onboarding, real saved checkbox/counter progress and reload, next-day rollover/target/archive/restore, explicit backup replacement, two-tab atomic increments, corrupt storage preservation, failed saves, responsive 320/390/1440px light/dark layouts, three-section navigation and axe checks. Tracker axe scans have no violations. Mobile dark and desktop light screenshots were visually inspected; generated artifacts remain ignored.

The browser run found native controlled checkboxes reverting briefly while waiting for the storage lock. The checkbox now immediately reflects the requested state with a Saving indicator, keeps the score tied to confirmed storage and rolls back on failure; browser coverage verifies that failure. Tests also scope error alerts away from Next.js's route announcer. This is browser-local persistence evidence only: no live authentication, PostgREST requests, cloud ownership/synchronization, provider calls, quit engine, changing timezone, real-device Safari/Firefox or full screen-reader review is claimed. The fixed confirmed timezone and device clock determine dates. Existing SQL migrations and their 609 hosted assertions are unchanged; no staging migration was applied.

Manual use: open `/habits`, confirm the timezone, add a habit and log progress; reload, correct it and export from Profile. Keep the same site origin and save backups before changing addresses/devices. [PR #4](https://github.com/srihas115/habiting/pull/4) is merged into dev as `d8b4992` with owner approval after the CI limitation was disclosed. Its feature Preview on `b72b87e` is READY and the stable `/habits` alias returns unauthenticated HEAD 302 to Vercel sign-in; see [deployment evidence](../operations/deployment.md). Hosted CI results are separate from these local checks.

### CI installation correction

The first feature push triggered the inherited workflow on `b72b87e`: [push run 50953520904](https://github.com/srihas115/habiting/actions/runs/50953520904) completed successfully, including inherited pinned-Node download and `playwright install --with-deps chromium` steps on a disposable GitHub runner. Those extra runtime/browser downloads conflicted with the owner's locked-dependencies-only permission. The duplicate PR run was cancelled during that step when noticed. Local testing used only already installed Chrome; neither run applied staging migrations.

The workflow now selects the exact pinned Node only if already present in the runner's tool cache or PATH, requires preinstalled Chrome, runs the approved locked `npm ci`, and executes browser tests with `PLAYWRIGHT_CHANNEL=chrome`. Node/Chrome installation and browser/system-package downloads have been removed. A missing tool now fails with an explicit message rather than installing software. PostgreSQL tests continue to use installed tools only. Hosted results for this corrected workflow must be checked separately; the earlier passing run does not prove the new prerequisites are available.

Corrected-head evidence on `82d3ede`: [CI run 50953982194](https://github.com/srihas115/habiting/actions/runs/50953982194) stops at the prerequisite check: **Pinned Node 24.22.0 is not preinstalled. Software installation is disabled.** No app/SQL/browser tests execute in that corrected run, and Chrome availability is not reached. No replacement runtime was downloaded or version changed. Local 79-unit/27-browser checks remain passing evidence. Hosted CI stays blocked until a runner with the required tools already available is supplied or the owner changes the install restriction; no new runner, credential or access was provisioned.

Post-merge verification: dev merge `d8b4992` has the exact same tree as feature head `b425fd5`; no application test rerun was needed for the merge. Vercel's dev Preview is READY and protected (HEAD `/habits` → 302 to `vercel.com`). [Dev CI run 50954458998](https://github.com/srihas115/habiting/actions/runs/50954458998) remains blocked at the preinstalled runtime check. The merge adds no software installation or new test-success claim. See [merge/deployment evidence](../operations/deployment.md#tracker-merge-into-dev-2026-12-21-local-date).

## Google sign-in slice (2026-12-21)

The owner replaced Descope with Google-only Auth.js sign-in and approved the new dependency. `@descope/node-sdk` and `@descope/react-sdk` were removed; `next-auth` 4.24.15 (current stable; v5 is still beta) was added with an exact pin. Its peer ranges cover Next 16 and React 19, and `npm audit --omit=dev` reported 0 vulnerabilities. No other dependency versions changed.

Local evidence on `feat/google-login`: **88 unit tests across eight files** pass. They include strict configuration validation without echoing values, a verified-email-only Google policy, one provider, secure stateless sessions, same-origin redirects and a minimal session payload. Format, lint, typecheck and production build also pass. The standard installed-Chrome suite passes **36 browser tests**, with 4 configured-only cases skipped; unconfigured `/api/auth/*` routes return 503 no-store without cookies. A separate run with a synthetic Google client passes all **11 applicable auth browser tests**:

- providers list only Google, and the account shows signed-out without a session;
- sign-in redirects to Google's authorization endpoint with the exact client ID, `redirect_uri=<origin>/api/auth/callback/google`, `openid email profile`, PKCE S256, `state`, `select_account` and an HttpOnly PKCE cookie;
- a forged callback is rejected (missing state cookie) without a session cookie;
- a forged session cookie is treated as signed out;
- axe passes at 320/390/1440px in light and dark themes.

These synthetic cases do not prove a real Google account round trip, Supabase RLS or cloud isolation; the owner's live test in [auth setup](../operations/authentication-setup.md) is still required. Hosted CI remains blocked by absent preinstalled Node 24.22.0.

## Superseded: managed email/password and email-code session slice (2026-12-21)

The owner authorized official auth SDKs and necessary setup, then deferred Google. React 3.7.2 / Node 3.1.0 Descope SDKs were added with exact pins; existing dependency versions were preserved. The initially attempted Next.js 1.1.1 wrapper had a missing published server export and was removed, rather than deep-importing its internals. Only the official SDKs needed by the managed-flow implementation remain.

Current unit evidence: **97 passing tests across ten files**, including configuration redaction, strict origin/nonce/bounded completion, persistent Secure/HttpOnly host-only cookies, incomplete-session rejection, refresh rotation transport, sign-out and revocation failure, SDK verification binding, wrong project/kind/expiry, password-only/OTP-only/Google/client-set-policy rejection and flow-graph paths. The flow graph tests require password, a later email-code verification and the secured policy action before every successful end; recovery returns to fresh login. Descope ValidateFlow and ImportFlow dry run returned no diagnostics before creation.

Local `npm run check` passes (97 unit tests plus formatting/lint/types/build). The standard installed-Chrome suite passes 36 browser tests, with two configured-only cases skipped; a separate synthetic configured-server run passes those two cases. The real blank managed password/email form was also rendered from the configured project in a fresh browser without entering credentials or sending email. Default template inputs received visible labels and inert legal links were removed in a validated flow update. The earlier Google/setup run was superseded by the email-first scope; do not treat it as a completed email login. Tests use installed Chrome and synthetic data only. Configured-browser transport/UI cases use a synthetic project and explicitly mocked status responses; they do not prove live email delivery, signed real provider assurance, code expiry/reuse, provider recovery/revocation, Supabase RLS or production account isolation. Those require the live acceptance in [auth setup](../operations/authentication-setup.md). Hosted CI remains separately blocked by absent preinstalled Node 24.22.0; no runtime/browser download was added.

Publication evidence: [PR #5](https://github.com/srihas115/habiting/pull/5) merged normally into dev as `de31f89`; its tree matches the reviewed feature head `f8e93bb`. The feature Preview built READY with all three branch-scoped public auth values; the dev merge also built READY (`dpl_7mjLws8KWA5vTXRYLTroDmupbCL9`) with its separately scoped canonical origin. The real blank managed form rendered with labeled email/password inputs, no Google option and zero axe violations in a fresh installed-Chrome context. No credentials were entered or email sent during that render check. Hosted CI continues to stop before tests at the preinstalled-runtime prerequisite; local verification and actual email/session proof remain distinct. See [deployment evidence](../operations/deployment.md) and [first-signup acceptance](../operations/authentication-setup.md).

## Current dev consolidation (2026-12-22)

`npm run check` passes formatting, lint, strict TypeScript, **101 unit tests** and production build. Using installed Chrome, **48 browser tests pass**, with one unconfigured-auth case skipped because the browser server always uses synthetic configured Google auth. The feature tree was merged unchanged through [PR #6](https://github.com/srihas115/habiting/pull/6) as `7dbba92`. Its protected Vercel Preview is READY and native Chrome visibly renders Google sign-in. [Post-merge CI](https://github.com/srihas115/habiting/actions/runs/51014275184) was inspected and stops before application checks at missing preinstalled Node 24.22.0. No hosted test pass is claimed.

`npm run test:db` now succeeds with local process permissions: all four migrations apply to a disposable cluster, the existing **609 SQL assertions** pass, and **7 driver-level integration tests** exercise actual PostgreSQL under the restricted runtime role. The runner accepts no remote target; `*.dbtest.ts` connects only through its validated temporary Unix socket. PostgreSQL is stopped and the directory removed. Coverage includes owner/receipt isolation, protected identity columns, forced RLS/client-role denial, pooled-context reset, privileged/incomplete identity rejection, concurrent initialization/increments, duplicate retries/payload conflicts and stale checkbox/import rejection. Earlier sandbox initialization failures are historical.

Browser fixtures use Auth.js-generated synthetic sessions and explicitly empty `HABITING_DATABASE_URL`, never the owner's Google credentials or hosted database. Cloud transport is mocked and its results prove rendering/controls, independent desktop/phone contexts, response reconciliation, next-day history, explicit archive/backup import, lost-response retry and account-change locking. Separate account-local browser cases use real authenticated discovery/Auth.js endpoints and actual storage: same-account persistence after sign-out/sign-in, another account's empty tracker, no habit POST payload, concurrent tab counters, retained guest archives and explicit browser-only backup replacement.

Sign-out tests use actual Auth.js endpoints and prove cookie clearing, direct-route/API denial, other-tab locking, back navigation and retry after a failed sign-out. Unit tests cover actual Auth.js cookie verification, expired/forged/non-Google rejection, origin/input/stream-size checks, redacted errors, account namespaces, corruption/quota preservation and stale backup rejection. Axe checks pass at the existing responsive sizes; mobile dark/desktop light screenshots were visually reviewed. Private auth values were absent from browser JavaScript assets and the staged source diff. No runtime/browser/system software was downloaded; only the two explicitly approved PostgreSQL packages and locked dependencies were installed.

Pending: [hosted database activation](../operations/cloud-sync-setup.md), a real Google/hosted-cloud two-account/two-device round trip, Safari/Firefox/real phone hardware, broader assistive-technology/manual zoom review, and backup/retention/deletion before a public release. The owner reports the earlier Google sign-in works; the agent has not performed that live account round trip. Exact deployment/branch cleanup evidence is in [deployment](../operations/deployment.md).

## MCP endpoint and bridge (2026-12-23)

Synthetic MCP tests cover current discovery/per-request metadata and header mismatch errors; legacy initialization; bearer identity derivation for two subjects; missing/forged/expired credentials; origin, schema, date and stream-size rejection; null eligibility, precise proportional scores and local/DST history; counter and versioned checkbox commands; duplicate request receipts; ambiguous names; quit presumed/pending/missed states and check-ins; and redacted storage failures. Repository behavior is a command/receipt fixture, not hosted SQL isolation evidence. `npm run test:mcp` separately exercises the stdio bridge against disposable loopback HTTP, including forwarded credentials/metadata, notification suppression, protocol errors, unsafe URL rejection and input limits. A dedicated Playwright MCP case checks the cloud Settings disclosure and token-request failure recovery. See [setup and live acceptance](../operations/mcp-setup.md). No live ChatGPT connection is claimed.

Local MCP/main consolidation verification: formatting, lint, generated route types/TypeScript and **179 unit tests in 24 files** pass; both stdio bridge tests pass. The webpack production build (`npm run build -- --webpack`) passes. Default Turbopack hits a local CSS-worker port-permission error, including on the escalated retry, so `npm run check` as a whole is not claimed passing. Full installed-Chrome browser run: 69 passed, one skipped and one stale landing-link failure; the corrected final case passes on a targeted rerun. Earlier failures exposed the nested Escape bug and stale native-select/homepage expectations; these were fixed and pass in that full run. No SQL migration or native app code changed; no SQL/native build or live ChatGPT test is claimed by these checks. CI now also runs the bridge tests; hosted CI results remain separate.

## Per-habit activity chart verification (2026-12-23)

On isolated branch `feat/habit-activity-history`, format/lint/generated route types and **185 unit tests** pass. Six new pure history cases cover untracked/zero/explicit-zero distinctions, dated target edits, deleted/restored gaps, fractional intensity, other-habit isolation, checkbox corrections, 53 Sunday-first weeks, leap day and account-local/DST labels. `npm run build -- --webpack` passes. Default Turbopack cannot resolve the dependency symlink outside the worktree root; it is not reported as passing. No package installation or dependency upgrade was needed.

The full installed-Chrome browser suite passes **74 cases with one unconfigured-auth case skipped**. Four new cases at 390/1440px in light/dark check keyboard disclosure, accessible chart summaries, exact dated targets, untracked versus zero inspection, no writes while browsing, mobile containment/scrolling and existing historical correction updating the chart. Axe reports no violations. Desktop dark and phone light screenshots were visually reviewed. The chart reads synthetic account fixtures in these tests, not real Google/cloud history. The owner subsequently authorized the habits-only main merge, using the same verified application tree. The separate Android setup remains untouched; source merge does not itself prove hosted deployment readiness.
