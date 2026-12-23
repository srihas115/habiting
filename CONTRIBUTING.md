# Contributing to habiting

Read [README.md](README.md), [ROADMAP.md](ROADMAP.md), [AGENTS.md](AGENTS.md) and the relevant design documents before changing code. Follow the owner's current instructions and existing approvals. A roadmap entry describes possible work; it does not authorize speculative features or advancing phases.

## Development setup

Use Node 24.22.0 from `.nvmrc`, then `npm ci` and `npm run dev`. The preview runs on loopback at http://127.0.0.1:3000. No backend credentials are required for the welcome/catalog. The current `/habits` source requires Google sign-in; an optional restricted database connection enables cloud sync, while its absence keeps tracking account-separated in this browser. See [cloud setup](docs/operations/cloud-sync-setup.md). Browser tests use synthetic sessions and mocked cloud transport, and the database runner uses only a disposable local cluster. Follow [backend setup](docs/operations/backend-setup.md) for future private services; use synthetic data and separate local/staging/production configurations.

## Working on a change

Use [the documentation index](docs/README.md) to find product, engineering, operations and archived guides. Keep unit tests beside their source; test-runner configs and browser tests belong under `tests/`. When moving files, update links, config-relative paths, npm commands and ignores together.

- Choose a small, independently useful scope. Per the owner’s consolidation preference, small approved changes may go directly to dev after verification; use a short-lived branch/PR for larger work. Reference a roadmap ID and real GitHub issue if one exists; do not invent issue numbers or create duplicates merely to fill the roadmap.
- Inspect the working tree, preserve others' work, and avoid unrelated rewrites. Use descriptive commits and a PR for larger changes. Keep `main` functional; never force-push shared history.
- Put reusable scoring/date/streak rules in pure domain modules. Keep provider calls, credentials and authorization on the server. Prefer simple existing abstractions over new packages/services without a demonstrated need.
- Use [Design guide](docs/product/design.md), semantic CSS tokens and Tabler Icons. Check mobile/desktop, light/dark/system, keyboard labels/focus, touch targets, empty/loading/error states and reduced motion for UI changes.
- Add meaningful tests for business rules and risky workflows. Do not add tests that merely mirror a cosmetic edit. A mock repository is not evidence of real PostgreSQL ownership, transactions or OAuth correctness.
- Follow [architecture](docs/engineering/architecture.md), [integrations](docs/engineering/integrations.md), [security](docs/engineering/security.md) and [product rules](docs/product/requirements.md). Never infer that design-only schema/security controls exist in production.

## Validation

Run `npm run check` for format/lint/typecheck/unit/build verification when changing application code. For relevant UI/navigation changes, build first, then run `npm run test:e2e` with Playwright Chromium installed; installed Chrome can use `PLAYWRIGHT_CHANNEL=chrome`. CI requires the pinned Node and Chrome to be preinstalled and reports missing tools without downloading them; it installs only locked project dependencies. The browser suite starts its own port-3000 server, so stop any existing preview first. See [testing instructions and limits](docs/engineering/testing.md).

For documentation-only changes, run formatting, local-link/path validation, and check claims against actual code/history; do not rerun unrelated browser suites without a reason. Report which checks ran, where they ran and what remains unverified. Hosted CI and local results are separate evidence.

For schema/RLS changes, run `npm run test:db` using already installed PostgreSQL tools; see [database tests and staging procedure](docs/operations/database.md). This harness creates only a disposable local cluster and synthetic fixtures. Never run its bootstrap/tests on a hosted project. If tools or execution permissions are missing, report that without installing software, creating credentials or expanding access.

## Documentation in the same change

- Update the affected IDs in [ROADMAP.md](ROADMAP.md) whenever work is implemented, modified, deferred or removed: checkbox, named status, priority, complexity, dependencies, evidence and limitations.
- Add completed user-visible changes, fixes, compatibility notes and removals to [CHANGELOG.md](CHANGELOG.md) under Unreleased. Version/tag a release only when it actually exists.
- Update README setup/commands and the canonical architecture/integration guides when behavior or configuration changes. Update setup/security/testing details and agent guidance as needed.
- Use links to canonical docs instead of copying parallel roadmaps or contradicting status summaries. Preserve historical approvals while clearly labeling superseded phase numbering.
- Link the actual PR/issue when available. Do not mark a feature complete merely because a helper, mock, screen or dependency exists.

## Privacy, secrets and external services

Never commit `.env.local`, tokens, passwords, OAuth secrets, encryption master keys, private habit names/reflections, real provider fixtures or screenshots containing private data. Public configuration alone gets `NEXT_PUBLIC_`. Do not request that someone paste secrets into chat or a public issue. Use server-verified identity, owner-scoped database context, RLS and transactional/idempotent writes when implementing the backend.

Do not collect third-party passwords/session cookies or enable unapproved/unreliable APIs. Do not add advertising/analytics scripts to private views, create paid services, enable billing, change account access or launch publicly without the corresponding authorization. A new roadmap proposal does not settle the subscription-versus-one-time-payment decision.

## Pull requests and releases

Explain the concrete resulting behavior, scope, roadmap IDs, relevant validation and material limitations. Include screenshots/manual checks for UI changes and migration/rollback considerations when applicable; keep secrets out of artifacts. State clearly if a provider/database/preview is not configured. Do not claim success for checks that did not run.

Phase completion requires working behavior, relevant tests, manual review, preview where appropriate, documented limitations and owner feedback/approval. An ordinary PR merge does not itself approve later phases, live payments/ads or public rollout. Keep release notes, actual tags and the changelog aligned.
