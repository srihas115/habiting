# habiting — instructions for future coding agents

## Start here

Read this file, [README.md](README.md), [ROADMAP.md](ROADMAP.md), and the current user's instructions before editing. Inspect the actual working tree and recent commits; do not assume this handoff describes the latest implementation. Preserve unrelated edits.

Handoff recorded 2026-12-19: the owner approved the foundation and separately requested the modular integration foundation. The current five-phase organization in ROADMAP.md supersedes old phase numbers. Phase 1 MVP is at the foundation stage: Next.js preview, themes, validation, scoring/date utilities, integration helpers/tests and CI configuration exist. Version-controlled core/quit/integration tables and RLS plus a synthetic local SQL suite now exist; no migration has been applied to staging. The initial local SQL run was sandbox-blocked; [hosted CI](https://github.com/srihas115/habiting/actions/runs/50651294765) on 2026-12-20 now passes 609 SQL assertions, 64 unit tests, 15 browser tests and app checks. See [database guide](docs/operations/database.md). The owner prioritized a browser-local daily tracker on 2026-12-21. `/habits` now implements that local slice under MVP-21, with no account or cloud synchronization; local format/lint/types/build, 79 unit tests and 27 browser tests pass. [PR #4](https://github.com/srihas115/habiting/pull/4) merged into dev as `d8b4992da44a40198260fa0a85d816d9182ec8de` on 2026-12-21 (local date), with owner approval after the CI limitation was disclosed. The dev tracker Preview is READY/protected; corrected hosted CI stops at missing preinstalled Node 24.22.0 under the no-extra-install rule. See deployment/testing guides for exact evidence. Cloud profiles/persistence, quit tracking and live habit-provider connections do not exist; the managed email session slice is tracked separately below. The auth proof and complete private alpha remain MVP prerequisites; no phase is complete. The owner approved public main/protected dev on free services only. PR #1 is merged, dev exists, and the initial Vercel Production foundation is READY; the Git-sourced dev Preview is READY and redirects unauthenticated visitors to Vercel sign-in. The original source branch was fully merged, then deleted locally and on GitHub at the owner's request; its commits remain in main/dev history. See [deployment setup](docs/operations/deployment.md) for exact targets, evidence and agent tooling. Do not infer implementation approval for all roadmap items from this documentation request.

Update this status and the roadmap when actual work or approvals change. Never claim planned checks, integrations, previews, or protections are working without evidence.

## Naming

The owner renamed the project and GitHub repository to lowercase `habiting` on 2026-12-19. Use https://github.com/srihas115/habiting and the centralized brand default. The old external mockup hostname is a reference URL, not an outdated project identifier.

## Product and scope

habiting helps users build positive habits and quit unwanted behaviors. Make small progress visible and rewarding, without guilt or manipulative engagement. The four destinations are Habits, Quit, Progress, Profile. Responsive web comes first, then PWA, then Expo/native after validation.

Follow [the original specification](docs/product/specification.md) and [product rules](docs/product/requirements.md). Work in small independently testable phases. Finish authorized work; ask only for unresolved choices or phase transitions required by the owner. Do not repeatedly request approval already given. Do not silently advance phases, create paid services, enable billing/ads, or launch publicly. Record explicit approvals and unresolved decisions in the roadmap, not only chat.

## Read the relevant design documents

- [Historical foundation plan](docs/archive/phase-0-plan.md): proposed stack, first deliverable, policies requiring review.
- [Architecture](docs/engineering/architecture.md): versioned tables/RLS, dated configuration, proposed mutation protocol and identity mapping. [Database guide](docs/operations/database.md): local tests and operator-only staging application.
- [Authentication](docs/engineering/authentication.md): evidence, caveats and live proof checklist; provider selection is provisional.
- [Backend setup](docs/operations/backend-setup.md): owner actions versus agent implementation, environment values and readiness checks.
- [Testing](docs/engineering/testing.md), [security](docs/engineering/security.md), [development and costs](docs/operations/development.md).
- [Design guide](docs/product/design.md): Linear-inspired minimalism adapted to habiting, semantic themes and Tabler Icons.

## Engineering direction

Proposed: one Next.js App Router app, React, strict TypeScript, Tailwind, accessible component primitives, Zod, Supabase PostgreSQL with SQL migrations and RLS. Verify current stable compatible versions at implementation time and pin the runtime and lockfile. Descope is the first managed-auth proof candidate, not an approved final selection.

Keep scoring/date/streak logic in pure TypeScript independent of React and persistence. Keep auth, authorization, and data access in server modules. Prefer one implementation of each business rule and small modules over a monorepo, microservices or speculative abstractions. Add native/shared packages only when needed. Use CSS/SVG for initial motion/rings, and Tabler named icon imports; do not introduce Lucide as a second icon set.

The supplied Three.js skills and hackathon-tools links are reference material, not installed tools, approved dependencies, or additional feature scope. There is no current need for 3D, AI features, payments or a second backend.

## Non-negotiable domain rules

1. Daily score is `100 * mean(clamp(count / target, 0, 1))` over eligible habits. Every increment earns proportional credit. Keep precision internally; round only for display. Empty eligibility means no score, not 100% or a failure.
2. Counters stay between zero and a positive integer target. Boolean target is 1. Decrement/uncheck supports corrections even after completion. Completed habit count is separate from the fractional score.
3. Regression fixture: `[2/3, 9/10, 1, 0]` gives 64.166666…%; reading one more page gives 66.666666…%, a 2.5-point change.
4. UTC event times and immutable local calendar dates have different purposes. Use the user's confirmed IANA zone. Switch day records at midnight; do not delete or overwrite yesterday. Never use elapsed 24-hour division as local-day arithmetic.
5. Version targets, units, tracking types, modes and active intervals, including dates with no progress row. Past targets and archived gaps must remain correct after edits/restores. Next-day target/type/unit edits and archive/restore effectiveness were approved with the foundation plan; implement them in the relevant tracking phase.
6. Automatic quit success is presumed; manual check-ins are confirmed. Today pending does not break yesterday's streak. Missing a complete date breaks consecutiveness without proving relapse. Resets preserve previous periods, bests and earned milestones.
7. Missing categories, untracked dates, unknown outcomes and zero progress are distinct. Do not fabricate starter history or infer sensitive addiction categories.

## Authentication, storage and privacy

Use established provider SDKs for credentials, Google OAuth, recovery, sessions, linking and token validation. Do not implement custom password/session infrastructure. Password followed by email code on every fresh login is the requested experience; device trust or passwordless email sign-in is not an automatic substitute. Prove full-flow access enforcement at API and RLS boundaries before adopting the provider. If the exact flow/integration needs an unsupported feature or paid upgrade, report the concrete limitation and obtain the necessary decision.

Map verified issuer + opaque text subject to an internal UUID. Do not assume external subjects are UUIDs or that `auth.uid()` automatically works. Never merge accounts by email strings alone. Use user-scoped database context, RLS USING/WITH CHECK policies and composite parent/owner foreign keys. A client-supplied user ID is not authorization. Normal user operations must not bypass RLS using privileged keys.

Use atomic bounded deltas and idempotency receipts for counter retries; explicit desired state/versioning for checkboxes; unique streak/date check-ins. Reconcile optimistic UI with confirmed server state. Offline mutation queues are later-phase work.

Secrets belong in ignored local environment files or scoped host/provider secrets, never in code, chat output, logs, screenshots, tests or commits. Only explicitly public configuration gets a `NEXT_PUBLIC_` prefix. Do not request that the owner paste secrets into chat. Keep local, staging and production separate. Do not log private habit names, streak names, reflections or tokens; do not enable session replay or private-data ad targeting.

## Living documentation

Read [CONTRIBUTING.md](CONTRIBUTING.md). [ROADMAP.md](ROADMAP.md) owns development status; [CHANGELOG.md](CHANGELOG.md) owns completed change/release history; [Architecture](docs/engineering/architecture.md) and [Integrations](docs/engineering/integrations.md) own current technical designs. Use [the documentation index](docs/README.md) to find grouped product, engineering, operations and archived guides. Obsolete redirect files have been removed; do not recreate duplicate status or schema sources. Update affected docs in the same change as implementation, modification, deferral or removal. Include honest checkbox/status/priority/complexity/dependencies and real evidence/links; never invent a release, issue, deployment or passing check. Subscription versus one-time Premium and optional social sharing remain open roadmap decisions. No speculative feature is authorized merely by being listed.

## Workflow and verification

Runnable scripts and CI configuration exist; see README.md and package.json. Do not invent successful npm/test/build or hosted CI output. Run the checks appropriate to each change and report actual evidence plus remaining limitations.

Use Vitest for domain rules, meaningful React Testing Library interaction tests, Playwright for critical workflows, and database authorization tests when migrations exist. Include the explicit proportional-scoring example, dates/DST, historical edits and missing-day handling. Cloud work requires two-user isolation, concurrency, duplicate retry and incomplete-session access tests using synthetic accounts.

Check desktop/mobile, light/dark/system, visible keyboard focus, labels, touch targets, zoom and reduced motion. Sound defaults off. Local prototype persistence must be clearly labeled as unsynced. Do not ship inert action buttons or fake successful requests.

Use short branches, small descriptive commits and PRs for larger changes; keep main functional. Inspect diffs, avoid unrelated rewrites/destructive migrations, and keep requirements, setup, test results, known issues and roadmap current. A phase handoff includes working evidence, preview when appropriate, manual checklist, limitations and the next proposed step.

## References and special trigger

The existing independent remote is `https://github.com/srihas115/habiting`; confirm it before remote writes. `https://github.com/srihas115/daily-streak-counter` is read-only inspiration. Do not modify it or reuse its shared-password/public-streak access model.

The mockup was inaccessible during planning; do not claim it was visually reviewed. Retry access when useful for approved interface work.

Owner instruction: when the user types `/graphify`, read and follow the installed graphify skill before doing other work. The owner originally referenced `~/.Codex/skills/graphify/SKILL.md`; resolve the installed location rather than assuming the historical path exists. This environment's catalog listed `/Users/srihas/.agents/skills/graphify/SKILL.md`.

## New scope: third-party integrations

The owner requested modular third-party habit synchronization on 2026-12-19. Read [Integrations](docs/engineering/integrations.md) before extending it. `/settings/integrations` is currently a public catalog preview with no personal data or connection actions. WakaTime is the first tested adapter; storage migrations/RLS are versioned but not remotely applied; live OAuth, a durable repository implementation, scheduled jobs, webhooks and habit writeback are not implemented. Do not report mock-repository tests as SQL/RLS evidence. All adapters default off; unsupported providers cannot be enabled just by adding a flag. Secrets/provider calls belong in server-only modules. Preserve provenance, local dates, manual fallback and last successful progress through provider failures. Default imported/manual overlap is maximum, not addition. No third-party passwords or session cookies. Duolingo/LeetCode need authorization; Fitbit needs Google Health API access review; Anki needs a local bridge.

## Repository organization

Keep product/design requirements in `docs/product`, technical guides in `docs/engineering`, setup/deployment/database operations in `docs/operations` and historical plans in `docs/archive`. Index guides in `docs/README.md`; keep ROADMAP.md as the sole status source. Unit tests stay beside their modules; Vitest/Playwright configs and browser tests live in `tests/`. Standard framework/package configs remain at root for automatic discovery. Update moved-file links, config-relative paths, npm scripts and ignore rules together. On 2026-12-21 the owner allowed `npm ci` for this repository's existing locked dependencies only, without upgrades. New/global packages, credential creation, service access expansion and remote database changes remain outside the current authorization. CI must select preinstalled pinned Node and Chrome rather than downloading runtimes/browser/system packages; missing tools must be reported. See testing notes for the inherited CI download caught and corrected on 2026-12-21.

## Lean project skills

`.codex/config.toml` disables 151 unrelated skill names (153 entries in the recorded catalog) and 10 local plugin bundles for this trusted project only. Keep Graphify, no-ai-slop, core Codex/browser infrastructure, a small gstack planning/review/QA set and the relevant Vercel deployment/environment/React skills. The GitHub/Vercel apps and configured Supabase/Descope/browser/Node MCP connections remain available. Shared installations and other projects are unchanged; cloud-managed app exposure is controlled separately and is not an account uninstall. Restart Codex or open a fresh project session to refresh its loaded catalog. Use additional skills only when a specific task needs them; re-enable their project entries explicitly rather than adding duplicate tools. See [Codex skill toggles](https://learn.chatgpt.com/docs/build-skills) and [project config](https://learn.chatgpt.com/docs/config-file/config-reference).

## Immediate working-model priority

The owner explicitly requested moving usable habit tracking ahead of cloud setup on 2026-12-21. Finish and preserve the browser-local `/habits` slice (MVP-21), then resume managed-auth proof and owned server commands. This is not approval to bypass RLS, apply staging migrations or adopt a final auth provider. Local records remain in `habiting.local-tracker.v1`; do not rename that key, re-bucket dates, discard corrupt data, fabricate history or replace stored data without a validated import and explicit confirmation. Target/type/unit/archive/restore changes start next local day, and old fractions remain tied to their dated settings. Maintain export/restore when changing URLs or transitioning to cloud storage.

## Email login slice in progress

The owner authorized the auth SDK and needed setup, then replaced Google-first scope with password → email-code on every fresh login; Google stays deferred/off. The implementation is tracked as MVP-22 and was merged from `feat/email-login` into dev through PR #5. The owner selected the existing displayed Descope project `P3NiO4cXup3l6AhcdjpKYpuv3PdQ` for setup. Its versioned `habiting-password-email` flow passed validation/dry run and was created; password and three-minute email OTP are enabled. React/Node SDKs are pinned without upgrading existing dependencies. The latest Next.js wrapper's published server export was missing, so use official React/Node packages directly; no deep-import workaround.

Do not authorize an arbitrary valid provider JWT. Session and refresh tokens must pass the provider SDK, configured project/audience/issuer, correct kind, both `pwd`/`email` methods and the root secured `habiting_auth_policy=password-email-code-v1` claim. A client `nsec` claim is not trusted. The flow must never skip the code for verified email/trusted devices; password recovery returns to fresh password login. Provider tokens are briefly in SDK memory at completion, not persisted by the client SDK; app endpoints install HttpOnly cookies only after verification. No app signing key or custom token minting is used.

[PR #5](https://github.com/srihas115/habiting/pull/5) merged into dev as `de31f89`. The exact feature Preview is READY/protected; three public auth values are scoped separately to the feature and dev Preview branches. Dev login deployment is READY/protected; main auth remains unconfigured. No full auth/RLS proof, live email delivery, production release or cloud habit isolation is claimed yet. Preserve the local tracker's storage and backups, keep Supabase trust fail-closed, and use [auth setup](docs/operations/authentication-setup.md) plus actual test evidence before activating more access. SDK/setup authorization is limited to the requested auth work and free services; it does not authorize software/runtime upgrades or database migration.
