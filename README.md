# habiting

Make progress visible. Make progress rewarding. Make perfection optional.

habiting is a private habit tracker in development: proportional daily habit progress alongside supportive quit tracking. The responsive website comes first; PWA and native apps follow validation.

**Status: a browser-local habit tracker is now implemented at `/habits`; the full private/cloud MVP is still in progress.** Track daily checkboxes and counters, correct progress, view earlier days and back up/restore your data without an account. Local verification passes (97 unit tests, 36 normal browser tests, two synthetic configured-browser cases and app checks); [ROADMAP.md](ROADMAP.md) records the exact verified scope and delivery order. The protected tracker Preview is READY; corrected hosted CI is blocked by missing preinstalled Node 24.22.0 under the no-extra-install rule. Supabase tables/RLS are versioned and covered by 609 hosted SQL assertions, but are not applied to staging. Email/password plus emailed-code sign-in is implemented and configured on dev under MVP-22, with live delivery/session proof pending; cloud habit accounts/synchronization, quit tracking and live integrations remain future work.

## Track habits today

Open the [working tracker](https://habiting-git-feat-local-habit-tracker-srihas115-projects.vercel.app/habits) (existing Vercel sign-in), or [run locally](http://127.0.0.1:3000/habits). The tracker is also merged into [dev](https://habiting-git-dev-srihas115-projects.vercel.app/habits). Keep using the address where you started; export/restore before switching origins. Confirm your timezone, add a checkbox or daily counter, and log each small step. The **Progress** tab opens the last 14 days; selecting a date lets you correct that day's counts using its original target. Target/type/unit changes and archive/restore start tomorrow; new habits start today at zero.

**Data stays in this browser and at this exact site address.** It is not encrypted or cloud-synced. Use **Profile → Download backup** regularly and before switching URLs, devices or browsers. **Restore a habiting backup** validates the file and asks before replacing local data. The confirmed timezone stays fixed in this first version; days follow the device clock. Browsers without Web Locks should use one tracker tab at a time. There are no imported starter records or provider requests.

## Email sign-in

`/login` offers **Continue with Google** when configured (Auth.js / `next-auth` 4.24.15 with the owner's own Google Cloud OAuth client); `/account` reads the encrypted 30-day session cookie on the server and offers sign-out. Only Google accounts with a verified email are accepted. Setup requires `NEXTAUTH_URL` (one exact origin), `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, set together; follow the [step-by-step Google setup](docs/operations/authentication-setup.md). Without these values, guest tracking still works and auth endpoints fail closed.

Provider-issued session/refresh tokens live in host-only HttpOnly cookies (Secure on HTTPS). Refresh cookies last up to 30 days, subject to the provider's expiry/revocation. Signing in currently remembers login only: local habits are neither uploaded nor isolated by account, and signing out does not erase them. Use a trusted browser and save backups. The managed flow is configured for the [email-login feature Preview](https://habiting-git-feat-email-login-srihas115-projects.vercel.app/login); feature deployment is READY/protected; [PR #5](https://github.com/srihas115/habiting/pull/5) is merged into dev as `de31f89`, and its deployment is READY/protected. Live delivery and full sign-in proof are pending.

## Deployments

| Environment | Branch | URL                                                                   | Access                          |
| ----------- | ------ | --------------------------------------------------------------------- | ------------------------------- |
| Official    | `main` | [habiting.vercel.app](https://habiting.vercel.app)                    | Public foundation demonstration |
| Development | `dev`  | [Dev preview](https://habiting-git-dev-srihas115-projects.vercel.app) | Vercel sign-in required         |

Both environments use one Vercel Hobby project. No paid services have been activated. Vercel Preview protection is separate from the application's email sign-in.

## Run locally

Use Node **24.22.0** (see `.nvmrc`) and npm. From this repository:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). No backend, API keys or `.env.local` are needed for the foundation or local tracker. If you use nvm, `nvm install` then `nvm use` selects the pinned runtime. The Next.js dev server binds to loopback only.

Optionally copy `.env.example` to `.env.local`. `APP_ENV` accepts `local`, `staging`, `production`; `APP_ORIGIN` must be an HTTP(S) origin and use HTTPS outside local. On Vercel staging previews only, an unset `APP_ORIGIN` derives from the exact generated `VERCEL_URL` hostname; explicit origins take precedence and production remains explicit. `NEXT_PUBLIC_APP_NAME` changes the name throughout the UI, metadata and branding configuration. Restart/rebuild after changing environment values. Theme preference and local tracker records are stored in this browser; tracking activity is not sent to a server.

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
- `src/config`: configurable brand and separately validated public/server configuration.
- `src/domain`: framework-independent scoring and local-date functions with unit tests.
- `tests`: test-runner configs and browser tests in `tests/e2e`; unit tests stay beside their source.
- `docs`: indexed guides grouped under `product`, `engineering`, `operations` and `archive`.
- `supabase/migrations`: version-controlled MVP and integration storage/RLS; no remote application.
- `supabase/tests` and `scripts/test-database.mjs`: isolated synthetic PostgreSQL tests.
- `.github/workflows/ci.yml`: checks on pushes and pull requests; Vercel Git integration handles deployments separately.

Supabase PostgreSQL is the approved database direction but is not yet integrated. Google sign-in through Auth.js replaced the earlier Descope evaluation on 2026-12-21; connecting signed-in users to database rows is still an open design step. [Database migrations, test prerequisites and staging instructions](docs/operations/database.md) are separate from the preview; the trust gate defaults to deny all access.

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

Delivery order: usable local tracking first (MVP-21), then provider-managed login/recovery/Google proof, Supabase token trust and owned transactional commands before cloud sync. Hosting protection does not implement private application accounts, habit storage or synchronization.

## Third-party integration foundation

Visit [Settings → Integrations](http://127.0.0.1:3000/settings/integrations) for the seven-provider catalog. The WakaTime server adapter, normalized import model, safe retry policy and credential helper are implemented and tested with synthetic responses. Nothing is connected or automatically synchronized yet: live OAuth, private habit/database persistence, durable workers and passing SQL/live RLS tests remain prerequisites. Versioned storage migrations and a SQL test suite are present; no remote schema is applied. [Architecture and rollout](docs/engineering/integrations.md) distinguishes implemented modules from planned infrastructure; [owner setup](docs/operations/backend-setup.md) lists required accounts/configuration.
