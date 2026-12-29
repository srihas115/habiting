# habiting — instructions for future coding agents

## Start here

Read this file, [README.md](README.md), [ROADMAP.md](ROADMAP.md), and the current user's instructions before editing. Inspect the actual working tree and recent commits; do not assume this handoff describes the latest implementation. Preserve unrelated edits.

Historical handoff recorded 2026-12-19 (current status is in ROADMAP.md): the owner approved the foundation and separately requested the modular integration foundation. The current five-phase organization in ROADMAP.md supersedes old phase numbers. Phase 1 MVP is at the foundation stage: Next.js preview, themes, validation, scoring/date utilities, integration helpers/tests and CI configuration exist. Version-controlled core/quit/integration tables and RLS plus a synthetic local SQL suite now exist; no migration has been applied to staging. The initial local SQL run was sandbox-blocked; [hosted CI](https://github.com/srihas115/habiting/actions/runs/50651294765) on 2026-12-20 now passes 609 SQL assertions, 64 unit tests, 15 browser tests and app checks. See [database guide](docs/operations/database.md). The owner prioritized a browser-local daily tracker on 2026-12-21. `/habits` now implements that local slice under MVP-21, with no account or cloud synchronization; local format/lint/types/build, 79 unit tests and 27 browser tests pass. [PR #4](https://github.com/srihas115/habiting/pull/4) merged into dev as `d8b4992da44a40198260fa0a85d816d9182ec8de` on 2026-12-21 (local date), with owner approval after the CI limitation was disclosed. The dev tracker Preview is READY/protected; corrected hosted CI stops at missing preinstalled Node 24.22.0 under the no-extra-install rule. See deployment/testing guides for exact evidence. Cloud profiles/persistence, quit tracking and live habit-provider connections do not exist; the Google sign-in slice (replacing the Descope email session slice) is tracked separately below. The auth proof and complete private alpha remain MVP prerequisites; no phase is complete. The owner approved public main/protected dev on free services only. PR #1 is merged, dev exists, and the initial Vercel Production foundation is READY; the Git-sourced dev Preview is READY and redirects unauthenticated visitors to Vercel sign-in. The original source branch was fully merged, then deleted locally and on GitHub at the owner's request; its commits remain in main/dev history. See [deployment setup](docs/operations/deployment.md) for exact targets, evidence and agent tooling. Do not infer implementation approval for all roadmap items from this documentation request.

Update this status and the roadmap when actual work or approvals change. Never claim planned checks, integrations, previews, or protections are working without evidence.

## Naming

The owner renamed the project and GitHub repository to lowercase `habiting` on 2026-12-19. Use https://github.com/srihas115/habiting and the centralized brand default. The old external mockup hostname is a reference URL, not an outdated project identifier.

## Product and scope

habiting helps users build positive habits and quit unwanted behaviors. Make small progress visible and rewarding, without guilt or manipulative engagement. The four destinations are Habits, Quit, Progress, Profile. Responsive web comes first, then PWA, then Expo/native after validation.

Follow [the original specification](docs/product/specification.md) and [product rules](docs/product/requirements.md). Work in small independently testable phases. Finish authorized work; ask only for unresolved choices or phase transitions required by the owner. Do not repeatedly request approval already given. Do not silently advance phases, create paid services, enable billing/ads, or launch publicly. Record explicit approvals and unresolved decisions in the roadmap, not only chat.

## Read the relevant design documents

For UI spacing changes, consult the [spacing checklist and audit prompt](docs/product/spacing-guide.md). Use the existing tokens in [DESIGN.md](DESIGN.md).

- [Historical foundation plan](docs/archive/phase-0-plan.md): proposed stack, first deliverable, policies requiring review.
- [Architecture](docs/engineering/architecture.md): versioned tables/RLS, dated configuration, proposed mutation protocol and identity mapping. [Database guide](docs/operations/database.md): local tests and operator-only staging application.
- [Authentication](docs/engineering/authentication.md): evidence, caveats and live proof checklist; provider selection is provisional.
- [Backend setup](docs/operations/backend-setup.md): owner actions versus agent implementation, environment values and readiness checks.
- [Testing](docs/engineering/testing.md), [security](docs/engineering/security.md), [development and costs](docs/operations/development.md).
- [Design system](DESIGN.md): Canonical design tokens, typography, spacing, layout, accessibility (WCAG 2.2 AA), and component rules. All UI changes must follow `DESIGN.md`.
- [Design guide](docs/product/design.md): Historical design direction notes; superseded by [DESIGN.md](DESIGN.md) for implementation rules.

## UI/UX Rules (Design Playbook)

Apply these rules on every screen built or changed:

1. Every tap target is at least `44px` (`44pt`).
2. Body text and form inputs are at least `16px`.
3. Proximity: label sits close over its own field, fields have more space between them, and groups more again.
4. Actions taking longer than `400ms` show progress right away.
5. Break lists or menus over about seven items into logical groups.
6. Text contrast is at least `4.5:1` against its background.
7. Group related settings together in one calm container.
8. Place the most important items first or last (serial position).
9. Carry complexity in the app with smart defaults and minimal busywork.
10. Multi-step or progress flows show how close the user is to done.
11. Show, don't explain: let affordances speak without noisy helper walls.
12. Reserve muted gray for dates and metadata; keep primary values and instructions high-contrast.
13. Keep the main feature one tap from home; never bury it in menus.
14. Buttons react within `100ms` (press scale or loading state) on tap.
15. Keep the primary button the same color, shape, and style on every screen.
16. Ask for permissions or accounts in context when needed, never prematurely.
17. Write specific inline errors under the field, never generic "invalid input" messages.
18. Offer Undo for a few seconds after reversible deletes/resets where supported.
19. Make buttons look like buttons, not tiny plain text links; use bottom sheets on small phones instead of centered modals, skeleton layouts instead of blank spinners, concentric corner radii (`inner = outer - padding`), and zero decorative eyebrow kickers or emojis as icons.

## Engineering direction

Proposed: one Next.js App Router app, React, strict TypeScript, Tailwind, accessible component primitives, Zod, Supabase PostgreSQL with SQL migrations and RLS. Verify current stable compatible versions at implementation time and pin the runtime and lockfile. Sign-in is Google-only through Auth.js (`next-auth` 4.24.15), selected by the owner on 2026-12-21; Descope was removed.

Keep scoring/date/streak logic in pure TypeScript independent of React and persistence. Keep auth, authorization, and data access in server modules. Prefer one implementation of each business rule and small modules over a monorepo, microservices or speculative abstractions. Add native/shared packages only when needed. Use CSS/SVG for initial motion/rings, and Tabler named icon imports; do not introduce Lucide as a second icon set.

The supplied Three.js skills and hackathon-tools links are reference material, not installed tools, approved dependencies, or additional feature scope. There is no current need for 3D, AI features, payments or a second backend.

## Non-negotiable domain rules

1. Daily score is `100 * mean(clamp(count / target, 0, 1))` over eligible habits. Every increment earns proportional credit. Keep precision internally; round only for display. Empty eligibility means no score, not 100% or a failure. On 2026-12-26 the owner decided a habit only starts counting toward daily scores, calendar rings, activity charts, and the tracking birthday on its first local date with `count > 0` (unchecking/decrementing the only logged day back to `0` un-starts it again; unstarted habits stay visible in the Habits list with a muted hint).
2. Counters stay between zero and a positive integer target. Boolean target is 1. Decrement/uncheck supports corrections even after completion. Completed habit count is separate from the fractional score.
3. Regression fixture: `[2/3, 9/10, 1, 0]` gives 64.166666…%; reading one more page gives 66.666666…%, a 2.5-point change.
4. UTC event times and immutable local calendar dates have different purposes. Use the user's confirmed IANA zone. Switch day records at midnight; do not delete or overwrite yesterday. Never use elapsed 24-hour division as local-day arithmetic.
5. Version targets, units, tracking types, modes and active intervals, including dates with no progress row. Past targets and archived gaps must remain correct after edits/restores. Archive (now called Delete) and restore follow a per-account setting chosen by the owner on 2026-12-23: right away, from tomorrow (default) or ask each time. Deleting right away discards that day's progress row for the habit after confirmation; earlier days and their settings are kept and the habit stays restorable. On 2026-12-23 the owner also added **Delete forever** (one or all deleted habits, after a pop-up warning), which removes the habit and all of its dated history; only already-deleted habits can be purged. On 2026-12-23 the owner chose a per-edit choice for target/type/unit changes: from today (today's progress carries over, capped at the new target; a checked box counts as 1) or from tomorrow. Earlier days always keep their dated settings.
6. Automatic quit success is presumed; manual check-ins are confirmed. Today pending does not break yesterday's streak. Missing a complete date breaks consecutiveness without proving relapse. Resets preserve previous periods, bests and earned milestones.
7. Missing categories, untracked dates, unknown outcomes and zero progress are distinct. Do not fabricate starter history or infer sensitive addiction categories.

## Authentication, storage and privacy

Use established provider SDKs for credentials, Google OAuth, recovery, sessions, linking and token validation. Do not implement custom password/session infrastructure. On 2026-12-21 the owner chose Google-only sign-in with their own Google Cloud OAuth client; a Google sign-in alone is sufficient and only Google-verified emails are accepted. Do not add password, email-code or other providers without a new owner decision. Prove full-flow access enforcement at API and RLS boundaries before adopting the provider. If the exact flow/integration needs an unsupported feature or paid upgrade, report the concrete limitation and obtain the necessary decision.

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

The owner explicitly requested moving usable habit tracking ahead of cloud setup on 2026-12-21. Finish and preserve the browser-local `/habits` slice (MVP-21), then resume managed-auth proof and owned server commands. This is not approval to bypass RLS, apply staging migrations or adopt a final auth provider. Local records remain in `habiting.local-tracker.v1`; do not rename that key, re-bucket dates, discard corrupt data, fabricate history or replace stored data without a validated import and explicit confirmation. Target/type/unit changes start today or tomorrow by the user's choice per edit; delete/restore timing follows the account's setting (default next local day); old fractions remain tied to their dated settings. Maintain export/restore when changing URLs or transitioning to cloud storage.

## Google sign-in

On 2026-12-21 the owner replaced the Descope password → email-code login (PR #5, `de31f89`, now superseded) with Google-only sign-in using their own Google Cloud OAuth client, approved Auth.js (`next-auth` 4.24.15, exact pin; v5 was beta) and asked for Descope to be removed entirely. Tracked as MVP-22; the feature is now merged into dev through PR #6. The old feature Preview remains for history export. Owner setup steps: [auth setup](docs/operations/authentication-setup.md). Variables: `NEXTAUTH_URL` (exact canonical origin), `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, all-or-none; unconfigured routes fail closed with 503.

Auth.js owns the OAuth exchange (PKCE/state, ID-token validation) and the encrypted 30-day HttpOnly session cookie; app code never mints tokens or handles passwords. Only the `google` provider with `email_verified === true` is accepted, redirects stay on the configured origin, and the session exposes only name/email/picture. The owner said to auto-merge by email if password accounts ever return; that would override the "never merge by email alone" rule and needs revisiting then. Auth.js cookies cannot be verified by Supabase RLS directly. The prepared first cloud slice instead uses server-verified Google identity and a restricted PostgreSQL role with transaction-local issuer/subject and forced RLS. Do not add token minting or privileged-key bypasses; hosted activation remains pending. The owner reports Google sign-in works; the agent verified the configured dev login form and local isolation/concurrency tests. No agent-run live Google/cloud round trip or hosted cloud isolation proof is claimed. The owner can retire the old Descope project and its Vercel variables. A Google Drive backup (ENH-10, one file updated on demand and on a user-chosen interval) is planned only.

## Current dev consolidation (2026-12-22)

The owner requested cloud sync across web/phone, visible complete browser sign-out, habits locked to the same Google account and Android-first/iOS-next roadmap entries. They explicitly approved `pg` 8.23.1 and `@types/pg` 8.23.1. They then requested all feature work merged into dev and fewer branches for small changes. [PR #6](https://github.com/srihas115/habiting/pull/6) merged normally as `7dbba9272548d799cdae8b802ed1437e6832b7d9`; its tree matches checked feature head `3922867`. Dev Preview `dpl_4CTW5wqv6sXhifZdv6NszCYKZ9uM` is READY, the stable alias is assigned, unauthenticated requests redirect to Vercel, and native Chrome shows the Google login form. Main/Production are unchanged. See [deployment evidence](docs/operations/deployment.md).

`/habits` and `/api/tracker` require a verified Google session. Without `HABITING_DATABASE_URL`, the server provides only an opaque namespace derived from Google's verified issuer/subject and server time; records remain in `habiting.account-local.v1.<namespace>`. Each local save rechecks the session, rejects sign-out/account changes and uses the account's Web Lock. Sign-out confirms Auth.js cookie removal, clears displayed state and locks other tabs. Browser storage is unencrypted; other device/browser origins remain separate until cloud activation. Preserve the older `habiting.local-tracker.v1` archive, all dated settings and explicit validated import/backup confirmation.

Cloud source/schema are merged but inactive. The separate `habiting_sync` document/receipt schema uses a non-owner/non-superuser/non-BYPASSRLS role, forced RLS, atomic commands and retry receipts. A configured database failure must not silently select local storage. Enabling cloud later offers explicit account-cache import; never silently upload/replace it. Existing Free-plan staging `bnyycjseuckmczeepyus` was inspected read-only: empty public schema, no sync schema, no recorded migrations. Applying only `20261222000100_cloud_tracker.sql`, creating its restricted credential and setting a dev-only database Secret still require explicit approval. Do not blanket-push older normalized migrations, activate their trust gate, or broaden the old read-only MCP grant. [Cloud setup](docs/operations/cloud-sync-setup.md) records the concrete target, private credential step and limits.

Local checks pass: format/lint/types/build, 101 unit tests, 48 browser tests with one unconfigured-auth case skipped, 609 SQL assertions and 7 real disposable PostgreSQL integration tests. Cloud browser transport is mocked; account-local tests use actual Auth.js/API endpoints and browser storage. Post-merge CI run 51014275184 stops at missing preinstalled Node 24.22.0; no check bypass or runtime/browser download was used.

Only main/dev remain locally. Completed cloud/email/funding remote work refs were deleted after ancestry checks; fully merged remote `feat/local-habit-tracker` and `feat/google-login` refs/previews remain solely for old history export. They are not outstanding work. Small approved follow-ups may go directly to dev after checks; use short-lived branches/PRs for larger work, and avoid removing a history-bearing origin before its backup/migration path is preserved. Main/public releases remain separately authorized. ROADMAP.md is the sole development-status authority; native apps and Drive backup remain planned, not implemented.

## MCP / AI tools (2026-12-23)

The owner requested MCP access to discuss and log progress, provided the official MCP reference and explicitly authorized merging prior dev changes into main. The current source adds `/api/mcp` plus six tools through the existing cloud repository, Settings connection controls, and `scripts/mcp-stdio.mjs` without new packages. Follow [MCP setup](docs/operations/mcp-setup.md). Reuse command validation/RLS/SQL receipts and preserve the full-access/30-day/no-individual-revocation disclosure for the existing mobile bearer. ChatGPT cannot use the copied bearer URL directly: private tunnel installation/credential setup or a maintained OAuth 2.1 server is still required. Do not claim live ChatGPT linking from mocked endpoint tests. The owner subsequently authorized a private ChatGPT tunnel and official tunnel-client installation using free services only. A personal tunnel was created/associated and the release-digest-verified client installed in `~/.local/bin`; the ignored local profile uses secret file references. No new auth provider, npm dependency or paid service was adopted. Runtime-key creation/secure entry and a real ChatGPT tool call remain pending; do not ask again for already-approved tunnel setup.
