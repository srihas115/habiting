# Changelog

Record notable completed changes here; [ROADMAP.md](ROADMAP.md) tracks unfinished work. The package currently declares `0.0.1`, but no versioned release/tag exists. All entries below are **unreleased development work**; the foundation demonstration is hosted, but no versioned release/tag has been created. Newest entries first; create a version heading only when an actual release/tag is approved and created.

## Unreleased

### Added

- iOS "Add to Home Screen" shows the habiting logo with the "habiting" wordmark and "by srihas" underneath. The artwork is `public/home-screen-icon.svg` (lettering outlined from Geist, SIL OFL), rendered at build time into the 180×180 PNG iOS requires. The suggested Home Screen name is "habiting" instead of a letter tile and the page title.

### Changed

- The tracker no longer shows a "Saved to your Google account · email" banner when cloud saving works. The unsynced browser-only label and the save-error notice remain.
- Habits can have an optional emoji icon: pick from 24 common habit emoji or type any single emoji. It shows beside the habit name and, like the name, changes immediately rather than the next day. Saved data and backups without icons stay valid; anything other than one emoji is rejected.
- Tracking options read just "Checkbox" and "Counter", and the Profile sync panel is one line.
- Keyboard and text-field focus rings use the theme green instead of purple in light and dark themes.
- The "habiting" logo at the top left of the tracker sidebar and home page now links to the home page.
- The home page footer shows the same GitHub, LinkedIn, GitHub Sponsors and Buy Me a Coffee links in place of the "A little, often." caption, on every screen size.
- The tracker sidebar shows small GitHub, LinkedIn, GitHub Sponsors and Buy Me a Coffee links (Tabler icons) in place of the "A little, often" note, following the TextFitAI footer.
- Removed the "Today is a fresh page" eyebrow, the "Every little bit counts." line (tracker and home page) and the settings note about next-day changes and timezone from the tracker.

- Google-account tracker/API and prepared RLS-scoped PostgreSQL document storage, atomic commands, retry receipts and explicit old-history import. Cloud database activation remains pending; no hosted sync is claimed.
- Account-separated browser tracking when no database is configured, with fresh session checks before local saves, sign-out/cross-tab locking and validated browser-only backup restoration. Old guest archives remain intact until explicit import.

- Google-only sign-in through Auth.js (`next-auth` 4.24.15) with the owner's Google Cloud OAuth client: **Continue with Google**, verified-email-only policy, PKCE/state OAuth, encrypted 30-day HttpOnly session, server-rendered account page and sign-out, plus step-by-step setup docs. The four Google variables are configured for the feature/dev Previews; the owner reports Google sign-in works. Google login and header/account sign-out are now merged/deployed on protected dev through PR #6; cloud storage remains inactive.

- Managed email/password → email-code login slice with provider-validated full-flow assurance, persistent HttpOnly cookies, renewal and sign-out, account/setup screens and a version-controlled Descope flow. Google is deferred; local habits remain unsynced and unassigned to accounts. Merged into dev through PR #5 with branch-scoped public configuration; live email/session proof is still pending.

- Browser-local `/habits` working model: confirmed timezone, daily checkboxes/counters, proportional progress, dated corrections/history, next-day target/archive/restore, reload persistence, storage recovery, cooperating-tab locks and portable validated JSON backup/restore. Local-only/unencrypted storage and absent cloud sync are explicit.

- GitHub Sponsors (`srihas115`) and Buy Me a Coffee (`srihas`) repository funding links, matching TextFitAI, with support links in the README. GitHub display remains pending publication to the default branch and the repository's Sponsorships setting.
- Version-controlled Supabase MVP/quit/integration storage migrations with RLS, issuer/opaque-subject mapping, same-owner constraints, dated settings and restricted client writes. Trust defaults to deny all; no remote schema/auth changes or provider activation.
- Disposable local PostgreSQL schema/RLS tests and CI command using installed tools only, plus operator staging instructions. Local SQL execution remains sandbox-blocked; hosted CI now passes 609 SQL assertions against a disposable database.

- Configured main/dev branches and a Git-linked Vercel Hobby project, preserving the original source branch. Production and the protected Git-sourced dev Preview are READY; public routes and the dev sign-in redirect were verified. Added deployment and agent-tooling guidance.

- Central root roadmap with the owner's five phases, checkboxes, priorities, complexity, dependencies, blockers, decisions and maintenance rules.
- Contribution guide and canonical `docs/engineering/architecture.md` / `docs/engineering/integrations.md` documentation.
- Next.js/React/TypeScript foundation with pinned dependencies/runtime, Tailwind semantic themes, Tabler Icons, local welcome page, working light/dark/system controls, and fallback pages.
- Pure proportional scoring/local-date utilities, environment validation, Vitest coverage, Playwright/axe preview checks, and GitHub Actions verification configuration.
- Seven-provider integration catalog preview; server-only adapter contracts, normalized evidence/criteria and deduplication, safe errors/retry-delay helper, credential-encryption helper, and fixture-tested WakaTime daily summaries.
- Backend setup, authentication evaluation, proposed database/security designs, testing evidence and AI-agent guidance. Schema references are not applied migrations.

### Changed

- The "habiting" wordmark in every header now has a small lowercase "by srihas" line beneath it (shared `BrandName` component; byline in the central brand config).
- Timezone choice (setup and Profile) is now a real dropdown of every IANA zone, grouped by region and labelled with the place and current UTC offset (for example "Chicago (GMT-6)"). A saved or device zone the browser does not list is still offered, so existing selections are kept.
- The account timezone is asked once at account creation and can be changed later in Profile. A change applies from then on; recorded days keep their dates, targets and recorded timezone. The Habits screen no longer shows the zone.

- Expanded future planning with example habits and a new-account tutorial, later paid Pro account/UI customization and redeemable owner-generated Pro codes, and a frontend redesign deferred to the end of Phase 5. These are roadmap entries only.

- Deferred optional Google Drive synchronization beside the existing Drive-backup roadmap item; Supabase remains the current cloud-sync direction. No Drive integration was implemented or enabled.

- Consolidated Google sign-in, account tracking, prepared cloud code and roadmap work into dev through PR #6; the dev Preview is READY/protected. Removed completed work refs while retaining history-export previews; main/Production remain unchanged.
- Split Phase 5 native-app planning into Android first (EXP-02), then iOS (EXP-06); both remain planned work.

- Removed Descope entirely (SDKs, managed flow JSON, custom session/refresh/logout routes and `DESCOPE_*`/`AUTH_ORIGIN` variables), superseding the password → email-code login slice.

- Merged the browser-local tracker and lean project tooling into dev through PR #4 after owner approval; verified its protected dev Preview. Retained the feature URL for existing local history and recorded the unchanged hosted CI prerequisite blocker.

- Prioritized the usable local tracking slice (MVP-21) ahead of managed-auth/cloud activation in the existing five-phase roadmap. No cloud security prerequisite was removed; locked dependency installation was approved without upgrades.

- Added a lean, project-scoped Codex configuration that disables unrelated skills and extra plugin bundles while preserving shared installations and the project's development connections.

- Organized guides into indexed product, engineering, operations and archive folders; moved design/test configs out of the root and removed obsolete redirect files. Updated links, test-runner roots/output paths, scripts and formatter ignores. Dependency declarations and lockfile ranges were checked offline; runtime verification now passes after the later owner-approved locked dependency install.

- Updated README deployment links, current feature status and main/dev workflow; corrected source-branch references after the fully merged `chore/rename-habiting` branch was deleted at the owner's request.

- Added optional streak freezes to the deferred Phase 2 roadmap, with eligibility/activation/counting rules left for later review. No streak-freeze functionality is implemented.
- Renamed app, package/lockfile, branding, namespaces, docs, Git remote and GitHub repository to lowercase `habiting` on 2026-12-19. `main` README is renamed; full app publication is in [PR #1](https://github.com/srihas115/habiting/pull/1), merged as `ffc7a02`.
- Reorganized the old development phases into the owner's current MVP, enhanced tracking, integrations, monetization/growth, and expansion phases. Existing approvals retain their original scope.
- Recorded the ad-free subscription proposal and optional social features as future decisions; no billing, ads or sharing has been implemented.

### Fixed

- Cloud database connections now trust the pinned public Supabase Root 2021 CA for Supabase hosts, keeping strict certificate and hostname verification. Without it every hosted cloud request failed with `SELF_SIGNED_CERT_IN_CHAIN`.
- Restored the separate agent, authentication, security, testing and changelog guides after a documentation assembly error; their historical guidance/evidence is retained.

- CI uses preinstalled pinned Node and Chrome and reports missing tools instead of installing runtime/browser/system packages. Locked project dependencies remain the only approved install. The inherited first feature run downloaded Node/Chromium before this correction; corrected CI reports missing preinstalled Node 24.22.0 and stops; local checks used installed Chrome.

- SQL test-runner lint failure caused by a double-space regex; the matcher now handles whitespace explicitly.
- Feature-branch Vercel staging Preview builds derive an unset origin from the exact deployment hostname. Explicit origins and production validation remain enforced; regression tests cover precedence, host validation and environment boundaries.

- Environment validation reports invalid field names without echoing submitted values.
- Preview completion-mark ARIA misuse and brand accessible-name mismatch identified during browser testing.
- Snapshot observation ordering compares timestamps as instants; integer projection handles floating-point boundary error.

### Compatibility notes

- Browser theme storage and integration credential namespaces changed with the rename. A previous preview theme preference is not migrated. No live integration credentials were stored, so no encrypted-token migration was needed. Reassess migration if such data is introduced later.
- The root `ROADMAP.md` remains the sole progress authority. Grouped documentation now uses lowercase filenames; old redirect paths were removed.

### Not yet available

Accounts/authentication, habit logging, quit/streak workflows, applied PostgreSQL/RLS, cloud persistence/sync, live OAuth providers, background jobs/webhooks, a complete private alpha, payments/ads, PWA or native apps. See roadmap items rather than assuming helper tests prove these workflows.

## Development provenance

- [Foundation commit af06834](https://github.com/srihas115/habiting/commit/af06834): web foundation and planning docs.
- [Integration commit a36a4a7](https://github.com/srihas115/habiting/commit/a36a4a7): integration foundation and WakaTime adapter.
- [Rename commit f85ecdc](https://github.com/srihas115/habiting/commit/f85ecdc): `habiting` app/code rename.
- [PR #1](https://github.com/srihas115/habiting/pull/1): source publication; a PR is not a release or deployment.
