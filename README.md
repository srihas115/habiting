# habiting

Make progress visible. Make progress rewarding. Make perfection optional.

habiting is a private habit tracker in development: proportional daily habit progress alongside supportive quit tracking. The responsive website comes first; PWA and native apps follow validation.

**Status: Phase 1 MVP foundations implemented; the MVP is not complete.** The welcome page, themes, scoring/date functions, configuration checks and integration helpers work locally. Habit logging, accounts, authentication, private database storage and live synchronization do not exist yet. [ROADMAP.md](ROADMAP.md) is the central progress reference and uses the current five phases; the older Phase 0 numbering is historical. Existing foundation/integration approvals retain their scope, and this documentation request does not authorize the remaining features.

## Run locally

Use Node **24.22.0** (see `.nvmrc`) and npm. From this repository:

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). No backend, API keys or `.env.local` are needed for the foundation. If you use nvm, `nvm install` then `nvm use` selects the pinned runtime. The Next.js dev server binds to loopback only.

Optionally copy `.env.example` to `.env.local`. `APP_ENV` accepts `local`, `staging`, `production`; `APP_ORIGIN` must be an HTTP(S) origin and use HTTPS outside local. `NEXT_PUBLIC_APP_NAME` changes the name throughout the UI, metadata and branding configuration. Restart/rebuild after changing environment values. Theme preference is stored on this browser; no tracking activity is collected or saved.

## Commands

| Command                                   | Purpose                                                  |
| ----------------------------------------- | -------------------------------------------------------- |
| `npm run dev`                             | Local development server                                 |
| `npm run build` / `npm start`             | Production build / local production server               |
| `npm run lint`                            | ESLint: TypeScript, Next.js and React Hooks rules        |
| `npm run typecheck`                       | Next.js route types and strict TypeScript                |
| `npm test` / `npm run test:watch`         | Domain/configuration unit tests                          |
| `npm run format` / `npm run format:check` | Prettier formatting / verification                       |
| `npm run check`                           | Format, lint, typecheck, unit tests and production build |
| `npm run test:e2e`                        | Playwright against the local production build            |

For browser tests, first run `npm run build` and `npx playwright install chromium`. On Linux, `npx playwright install --with-deps chromium` also installs required system libraries. Then run `npm run test:e2e`; the test runner starts/stops its own loopback server on port 3000, which must be free. Alternatively use your installed Chrome: `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. Never point these tests at production accounts. CI checks the same scripts using synthetic/example data only. Hosted CI status is separate from local validation; inspect the actual checks on [PR #1](https://github.com/srihas115/habiting/pull/1).

## Stack and structure

Next.js 16.5.3 App Router, React 19.3.1, strict TypeScript, Tailwind 4, Tabler Icons, next-themes, and Zod. Package versions are pinned in `package.json` and `package-lock.json`. ESLint 10 uses compatible Next.js/TypeScript/React Hooks plugins directly; the Next.js preset currently pulls plugins with older ESLint peer ranges. Vitest tests pure domain rules; Playwright and axe check real browser behavior and accessibility.

- `src/app`: welcome page, semantic CSS tokens, metadata and fallback screens.
- `src/components`: theme provider and working light/dark/system controls.
- `src/config`: configurable brand and separately validated public/server configuration.
- `src/domain`: framework-independent scoring and local-date functions with unit tests.
- `tests/e2e`: responsive/theme/accessibility and navigation smoke tests.
- `.github/workflows/ci.yml`: checks on pushes and pull requests; Vercel Git integration handles deployments separately.

Supabase PostgreSQL and Descope are the approved direction for evaluation, not integrated services. The real authentication proof must pass before a final provider choice. No migration, privileged credential or authentication SDK is needed for this welcome page.

## Project guides

- [Central roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)
- [Contribution standards](CONTRIBUTING.md)
- [AI agent instructions](AGENTS.md)
- [Third-party integration guide](docs/INTEGRATIONS.md)

- [Owner backend setup checklist](docs/backend-setup.md)
- [Future coding-agent guide](CLAUDE.md)
- [Phase 0 plan and approval](docs/phase-0-plan.md)
- [Design direction: Linear + Tabler Icons](DESIGN.md)
- [Product rules](docs/requirements.md)
- [Architecture and proposed schema](docs/ARCHITECTURE.md)
- [Authentication evaluation and proof checklist](docs/authentication.md)
- [Costs and environments](docs/development.md)
- [Testing evidence and manual checklist](docs/testing.md)
- [Security model](docs/security.md)
- [Product specification (name updated)](docs/product-specification.md)

## Deployment and next steps

The official foundation demonstration is live at **[habiting.vercel.app](https://habiting.vercel.app)**. `main` is the Vercel production branch. `dev` uses protected Previews in the same Hobby project; its stable [dev URL](https://habiting-git-dev-srihas115-projects.vercel.app) is READY and requires Vercel sign-in. The original `chore/rename-habiting` branch is preserved.

[Deployment setup and workflow](docs/DEPLOYMENT.md) records project IDs, environment separation, access protection, evidence and agent tooling. Work flows from feature branches into `dev`, then through an approved release PR into `main`. No paid services were activated. The [backend setup guide](docs/backend-setup.md) covers the later account/database proof; the public demonstration needs no backend.

Next within Phase 1: provider-managed login/recovery/Google proof, Supabase token trust and two-user authorization checks. Hosting protection does not implement private application accounts, habit storage or synchronization.

## Third-party integration foundation

Visit [Settings → Integrations](http://127.0.0.1:3000/settings/integrations) for the seven-provider catalog. The WakaTime server adapter, normalized import model, safe retry policy and credential helper are implemented and tested with synthetic responses. Nothing is connected or automatically synchronized yet: live OAuth, private habit/database persistence, durable workers and actual RLS tests remain prerequisites. [Architecture and rollout](docs/INTEGRATIONS.md) distinguishes implemented modules from planned infrastructure; [owner setup](docs/backend-setup.md) lists required accounts/configuration.
