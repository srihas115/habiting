# habiting

Make progress visible. Make progress rewarding. Make perfection optional.

habiting is a private habit tracker in development: proportional daily habit progress alongside supportive quit tracking. The responsive website comes first; PWA and native apps follow validation.

**Status: Google sign-in, account-locked tracking and sign-out are merged into dev through [PR #6](https://github.com/srihas115/habiting/pull/6), with a READY/protected Preview.** Cloud code is merged but database activation is still pending; tracking currently stays account-separated in the browser. The retained browser-local version remains available at its earlier deployment URLs; the current source requires Google sign-in for `/habits`. See [cloud setup and exact limits](docs/operations/cloud-sync-setup.md). Track daily checkboxes and counters, preserve dated history and import a local backup explicitly. Local verification passes 101 unit tests, 609 SQL assertions, 7 actual PostgreSQL integration tests and 48 browser cases (one unconfigured-auth case skipped), plus app checks. Cloud browser transport is mocked; hosted sync remains unverified. [ROADMAP.md](ROADMAP.md) records the exact scope and deployment status.

## Habit activity history

In the web Habits list, expand a habit’s **Activity** chart button to see a GitHub-style grid of its past 365 days. Green intensity follows the fraction of that date’s original target; untracked dates have dashed outlines. Use **Inspect a day** or the previous/next buttons for exact counts, then **Open this day** to correct existing history. This source feature is local until separately merged/deployed.

## AI / MCP

The source includes an authenticated `/api/mcp` endpoint for reviewing daily progress and quit streaks, logging habits and recording daily quit check-ins. Open **Settings → AI & MCP** in cloud mode for the URL and 30-day token. Bearer-capable clients can connect directly; the included Node stdio bridge supports local clients. ChatGPT requires a private tunnel or a separate OAuth integration; a URL/token alone does not connect its custom MCP UI. Follow [AI setup and exact access limits](docs/operations/mcp-setup.md). No new packages, external AI service or model API calls are required by the server.

## Track on dev

Open [dev habits](https://habiting-git-dev-srihas115-projects.vercel.app/habits) and sign in with Google. **Sign out** is in the tracker header and account page. Until cloud storage is connected, records stay in this browser for that Google account; another account has its own history. Existing dev guest records are imported only after explicit confirmation. Keep a private backup before changing site origins or devices.

## Retained browser-local tracker

Open the retained [browser-local tracker](https://habiting-git-feat-local-habit-tracker-srihas115-projects.vercel.app/habits) (existing Vercel sign-in). The current dev source adds account locking; this older feature Preview remains available for exporting history before moving origins. Keep using the address where you started; export/restore before switching origins. Confirm your timezone, add a checkbox or daily counter, and log each small step. The **Progress** tab opens the last 14 days; selecting a date lets you correct that day's counts using its original target. Target/type/unit changes and archive/restore start tomorrow; new habits start today at zero.

**On these retained older deployments, data stays in this browser and at this exact site address.** It is not encrypted or cloud-synced. Use **Profile → Download backup** regularly and before switching URLs, devices or browsers. **Restore a habiting backup** validates the file and asks before replacing local data. The confirmed timezone stays fixed in this first version; days follow the device clock. Browsers without Web Locks should use one tracker tab at a time. There are no imported starter records or provider requests.

## Google sign-in

`/login` offers **Continue with Google** when configured (Auth.js / `next-auth` 4.24.15 with the owner's own Google Cloud OAuth client); the server reads the encrypted 30-day session cookie, and **Settings → Your account** in `/habits` shows the signed-in Google account (`/account` now redirects there). Only Google accounts with a verified email are accepted. Setup requires `NEXTAUTH_URL` (one exact origin), `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, set together; follow the [step-by-step Google setup](docs/operations/authentication-setup.md). Without these values, `/habits` stays locked and auth endpoints fail closed. Cloud synchronization uses the optional restricted `HABITING_DATABASE_URL` connection described in [cloud setup](docs/operations/cloud-sync-setup.md).

Auth.js stores the session in an encrypted host-only HttpOnly cookie (Secure on HTTPS), valid for 30 days. The source now offers **Sign out** in the tracker header and account page; it clears the session, confirms sign-out and locks other tabs. Each Google account has separate cloud history. Existing browser-local records are imported only with explicit confirmation and kept intact. The sign-out/account-local changes are deployed on [dev](https://habiting-git-dev-srihas115-projects.vercel.app/login); the [older Google-login Preview](https://habiting-git-feat-google-login-srihas115-projects.vercel.app/login) is retained for history export. Cloud synchronization remains inactive. The owner reports Google sign-in works.

## Deployments

| Environment | Branch | URL                                                                   | Access                          |
| ----------- | ------ | --------------------------------------------------------------------- | ------------------------------- |
| Official    | `main` | [habiting.vercel.app](https://habiting.vercel.app)                    | Public foundation demonstration |
| Development | `dev`  | [Dev preview](https://habiting-git-dev-srihas115-projects.vercel.app) | Vercel sign-in required         |

Both environments use one Vercel Hobby project. No paid services have been activated. Vercel Preview protection is separate from the application's sign-in.

## Run locally

Use Node **24.22.0** (see `.nvmrc`) and npm. From this repository:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). No backend, API keys or `.env.local` are needed for the welcome/catalog. The current `/habits` source requires Google configuration. Without a database, it saves separate account-local history in the browser; cloud activation is described in [cloud setup](docs/operations/cloud-sync-setup.md). If you use nvm, `nvm install` then `nvm use` selects the pinned runtime. The Next.js dev server binds to loopback only.

Optionally copy `.env.example` to `.env.local`. `APP_ENV` accepts `local`, `staging`, `production`; `APP_ORIGIN` must be an HTTP(S) origin and use HTTPS outside local. On Vercel staging previews only, an unset `APP_ORIGIN` derives from the exact generated `VERCEL_URL` hostname; explicit origins take precedence and production remains explicit. `NEXT_PUBLIC_APP_NAME` changes the name throughout the UI, metadata and branding configuration. Restart/rebuild after changing environment values. Theme preference remains browser-local. Without cloud configuration, the authenticated tracker uses an account-specific browser cache and checks the session before each save; it sends no habit payloads to the server. Once cloud storage is configured, it sends account-owned commands to the server; local archives/caches are retained until explicitly imported.

## Commands

| Command                                   | Purpose                                                             |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                             | Local development server                                            |
| `npm run build` / `npm start`             | Production build / local production server                          |
| `npm run lint`                            | ESLint: TypeScript, Next.js and React Hooks rules                   |
| `npm run typecheck`                       | Next.js route types and strict TypeScript                           |
| `npm run test:db`                         | Disposable local PostgreSQL schema/RLS tests (installed tools only) |
| `npm test` / `npm run test:watch`         | Domain/configuration unit tests                                     |
| `npm run format` / `npm run format:check` | Prettier formatting / verification                                  |
| `npm run check`                           | Format, lint, typecheck, unit tests and production build            |
| `npm run test:e2e`                        | Playwright against the local production build                       |

For browser tests, first run `npm run build` and `npx playwright install chromium`. On Linux, `npx playwright install --with-deps chromium` also installs required system libraries. Then run `npm run test:e2e`; the test runner starts/stops its own loopback server on port 3000, which must be free. Alternatively use your installed Chrome: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. Never point these tests at production accounts. CI checks the same scripts using synthetic/example data only. Hosted CI status is separate from local validation; see [GitHub Actions](https://github.com/srihas115/habiting/actions).

## Stack and structure

Next.js 16.5.3 App Router, React 19.3.1, strict TypeScript, Tailwind 4, Tabler Icons, next-themes, and Zod. Package versions are pinned in `package.json` and `package-lock.json`; keep both aligned. Their locked dependency/peer ranges are consistent with the app's declared packages. The owner approved installation of existing locked packages on 2026-12-21; no versions or lockfile entries changed. ESLint 10 uses compatible Next.js/TypeScript/React Hooks plugins directly; the Next.js preset currently pulls plugins with older ESLint peer ranges. Vitest tests pure domain rules; Playwright and axe check real browser behavior and accessibility.

- `src/app`: welcome page, semantic CSS tokens, metadata and fallback screens.
- `src/components`: theme provider and working light/dark/system controls.
- `src/features/local-tracker`: browser-local habit UI, pure commands and validated storage/backups.
- `src/config`: configurable brand and validated public/auth/restricted-database configuration.
- `src/features/cloud-tracker`, `src/server/cloud`, `src/app/api/tracker`: authenticated account sync, transactional PostgreSQL storage and API. The local model/store remain for format compatibility and explicit archive import.
- `src/domain`: framework-independent scoring and local-date functions with unit tests.
- `tests`: test-runner configs and browser tests in `tests/e2e`; unit tests stay beside their source.
- `docs`: indexed guides grouped under `product`, `engineering`, `operations` and `archive`.
- `supabase/migrations`: version-controlled MVP and integration storage/RLS; no remote application.
- `supabase/tests` and `scripts/test-database.mjs`: isolated synthetic PostgreSQL tests.
- `.github/workflows/ci.yml`: checks on pushes and pull requests; Vercel Git integration handles deployments separately.

The first account-document tracker uses PostgreSQL through a restricted RLS-enforced role; its Supabase staging migration/connection are not yet activated. Google sign-in through Auth.js replaced the earlier Descope evaluation on 2026-12-21; connecting signed-in users to database rows is still an open design step. [Database migrations, test prerequisites and staging instructions](docs/operations/database.md) are separate from the preview; the trust gate defaults to deny all access.

## Project guides

Codex uses [project-only skill/plugin overrides](.codex/config.toml) to keep this workspace lean; shared plugins remain installed for other projects. A fresh Codex session refreshes the loaded catalog.

- [Documentation index](docs/README.md): product, engineering, operations and archived guides.
- [Central roadmap](ROADMAP.md): current phases, approvals, blockers and evidence.
- [Changelog](CHANGELOG.md), [contribution standards](CONTRIBUTING.md) and [agent instructions](AGENTS.md).

- [Deployment setup and release workflow](docs/operations/deployment.md).

## Support habiting

Support development through [GitHub Sponsors](https://github.com/sponsors/srihas115) or [Buy Me a Coffee](https://buymeacoffee.com/srihas). The repository's [funding configuration](.github/FUNDING.yml) uses the same accounts as TextFitAI. GitHub displays these options through its Sponsor button when the file is on the default branch and Sponsorships is enabled in repository settings.

## Branch workflow and next steps

GitHub has two long-lived branches: `main` for official deployments and `dev` for development. Create feature branches from `dev`, open PRs into `dev`, and validate the protected Preview before releasing through a `dev` → `main` PR. Main pushes deploy to Production; dev pushes deploy to Preview. Keep passing CI and review as part of each merge; CI is not currently a hard deployment gate.

The merged `chore/rename-habiting` branch was deleted locally and on GitHub at the owner's request. Its commits remain in the history of `main` and `dev`.

[Deployment setup](docs/operations/deployment.md) records project IDs, environment separation, access protection, verification and agent tooling. The [backend setup guide](docs/operations/backend-setup.md) covers the later account/database proof; the current public demonstration needs no backend credentials.

Delivery order: preserve the delivered local model/archive (MVP-21), activate and prove the requested Google-account cloud slice (MVP-05/07/10/15/22), then finish normalized profiles/storage and the remaining private MVP. Hosting protection does not implement private application accounts, habit storage or synchronization.

## Third-party integration foundation

Visit [Settings → Integrations](http://127.0.0.1:3000/settings/integrations) for the seven-provider catalog. The WakaTime server adapter, normalized import model, safe retry policy and credential helper are implemented and tested with synthetic responses. Nothing is connected or automatically synchronized yet: live OAuth, private habit/database persistence, durable workers and passing SQL/live RLS tests remain prerequisites. Versioned storage migrations and a SQL test suite are present; no remote schema is applied. [Architecture and rollout](docs/engineering/integrations.md) distinguishes implemented modules from planned infrastructure; [owner setup](docs/operations/backend-setup.md) lists required accounts/configuration.
