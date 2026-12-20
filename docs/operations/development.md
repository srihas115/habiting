# Development, costs and release workflow

Planning snapshot: 2026-12-19. USD before taxes, usage and messaging charges. Verify official pricing again before creating services. No purchases, upgrades or paid services were activated. The existing Vercel Hobby team now hosts the public foundation; the protected Git-sourced dev Preview is READY. Local foundation dependencies are now installed and pinned.

## Infrastructure budget

| Service       | Verified starting point                                                           | Limits and consequence                                                                                                            |
| ------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Supabase Free | $0; 500MB database, 1GB storage, 5GB egress, 50,000 Auth MAU                      | Two active projects, inactivity pausing after one week; do not assume production backup guarantees                                |
| Supabase Pro  | From $25/month, first project included; additional projects from $10/month        | Paid compute, storage and egress can exceed the base; configure spend controls                                                    |
| Descope Free  | $0; 7,500 MAU, all auth methods and MFA listed                                    | Five test users listed separately; verify what counts as a test user, project isolation, email limits and integration eligibility |
| Descope Pro   | Starts $249/month billed annually                                                 | Custom-domain/integration requirements could cause a large price jump; free MAU allowance does not settle all feature costs       |
| Vercel Hobby  | $0                                                                                | Quotas, preview-access rules and usage eligibility must fit the intended alpha; exceeding limits can pause service                |
| Vercel Pro    | Page currently shows $20/month and promotional/renewal terms mentioning $25/month | Budget $25 as a provisional base, check actual checkout terms; usage/seats may add cost                                           |

Sources: [Supabase pricing](https://supabase.com/pricing), [Descope pricing](https://www.descope.com/pricing), [Vercel pricing](https://vercel.com/pricing), [Hobby quotas](https://vercel.com/docs/plans/hobby).

Third-party auth also has a Supabase MAU meter beyond the plan allowance: [integration pricing](https://supabase.com/docs/guides/auth/third-party/overview). Do not simply combine provider and Supabase headline auth allowances. Supabase's [default email service](https://supabase.com/docs/guides/auth/auth-smtp) is restricted and unsuitable as an assumed production sender; selected provider delivery configuration and a verified domain must be checked before inviting testers.

Other auth options: [Clerk](https://clerk.com/pricing) lists 50,000 monthly retained users on Hobby (not the same unit as MAU), with MFA on Pro; [Cognito](https://aws.amazon.com/cognito/pricing/) lists 10,000 direct/social MAU free in Lite/Essentials, plus messaging charges; [Auth0](https://auth0.com/faq) lists 25,000 MAU free and feature-dependent paid tiers. These quotas alone do not prove the requested email-code flow is free.

Expected small alpha: **$0/month infrastructure target**, conditional on free-tier feature eligibility, provider email delivery and hosting usage terms. Local development requires no cloud bill. A modest paid baseline with Supabase Pro and Vercel Pro is approximately **$50/month**, or **$60/month with another small paid database project**, excluding auth upgrades, domain, email, overages and taxes. If Descope requires Pro, add its quoted cost and revisit the architecture before spending. A $9.99 lifetime purchase cannot be assumed to cover ongoing costs; monetization is Phase 4, with the payment model still an open decision in ROADMAP.md.

## Environment strategy

- Local: pinned Node LTS and npm lockfile; local Supabase via CLI/Docker when DB work begins; synthetic data and a development auth project.
- Preview/staging: isolated database and auth project/configuration; protected previews with synthetic/tester-approved data. No production credentials or payment keys. Require a tester allowlist when the Phase 1 MVP is ready for private alpha.
- Production: separate secrets, provider application, database, OAuth callbacks, domain and verified sender. Provision only with an approved release/budget.

Node 24.22.0 and exact package versions are pinned; README.md documents working scripts. `.env.example` contains only the consumed foundation variables. Validate server and public configuration separately with Zod when integration begins; fail clearly and redact errors. No service-role key in browser bundles. Do not add unused provider secrets to the local environment just to satisfy a placeholder.

Preview strategy: the approved foundation uses a single Vercel Hobby project with public main and Standard Protection for Previews; see [deployment evidence](deployment.md). Verify each actual dev deployment before claiming it is ready. Future PR previews use staging resources and explicit OAuth redirect allowlists. Do not allow arbitrary wildcard callbacks. A preview URL is not proof of tester privacy or authorization.

## Git and release workflow

The main/official and dev/Preview layout is configured as detailed in [Deployment](deployment.md). PR #1 is merged; the original source history remains in `main` and `chore/rename-habiting` is now absent. Use feature → dev → main PRs for subsequent work.

Keep `main` deployable; use short branches such as `chore/foundation`, `spike/auth-flow`, `feat/habit-scoring`. Small descriptive commits; larger changes use PRs with scope, validation, manual checklist and known limitations. CI gates typecheck, lint, formatting, unit tests and production build; DB and browser checks join when applicable.

Review deployment evidence before merging a phase. Record phase approval in the roadmap; merge does not authorize the next phase. Tag reviewed releases (for example `v0.1.0-alpha.1`) and keep release notes. Use additive database migrations; rehearse on local/staging and plan application rollback before production. Never rewrite unrelated work or push secrets. Provider configuration changes need recorded exports/version references, not just code review.

The original foundation and integration commits are published to main through PR #1. The GitHub repository and app were renamed to habiting on 2026-12-19. Initial Production deployment is READY and public HTTP 200; the Git-sourced dev Preview is READY and redirects unauthenticated requests to Vercel sign-in. Vercel connector and CLI access now work. No account/database/live-provider services were provisioned.
