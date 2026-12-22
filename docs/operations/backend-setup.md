# Backend setup guide for the owner and future agent

Written 2026-12-19. [ROADMAP.md](../../ROADMAP.md) defines the current five phases; references to the original foundation proof correspond to current Phase 1 MVP prerequisites. The existing staging MCP connection was verified read-only with `SELECT 1` and empty public-table metadata. No cloud resources or credentials were created, no OAuth grants changed and no migrations applied. This is a checklist to follow when the corresponding work is approved; it is not evidence that setup is complete. Dashboard labels may change: use the linked official documentation rather than guessing URLs, credentials or callback paths.

## Current sign-in slice

On 2026-12-21 the owner replaced the Descope password/email-code flow with Google-only sign-in through Auth.js and their own Google Cloud OAuth client, and removed Descope. Follow [Google sign-in setup](authentication-setup.md) for the exact owner steps. This does not apply Supabase migrations or complete provider-to-database trust. Sections 3–5 below are the older Descope proof plan, kept for history.

## What you need now

For the first local foundation, **no hosted backend is required**. The owner approved the stack and foundation on 2026-12-19. The scaffold now runs with `npm ci` and `npm run dev`; see [README.md](../../README.md). No environment values are required for the local welcome page.

For the Phase 1 authentication proof, you will need owner-controlled development resources: a Supabase project, a managed-auth development project (Descope first, provisionally), and two synthetic test accounts you control. Existing accounts can be reused, but use a new isolated project for habiting rather than the reference app's database. Choose free tiers only if their actual feature limits support the proof; do not add a card or upgrade just to unblock an unverified integration.

You do not need to rent a server, deploy a separate backend service, buy a domain, configure Stripe, or set up native apps for this step. Next.js handles the application API; Supabase hosts PostgreSQL; the selected managed provider handles sign-in. A domain and verified production email sender can wait until the relevant deployment/email review.

## Responsibility split

| You, as account owner                                                       | The coding agent, within approved scope                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Own vendor accounts, accept terms, choose region and approve any charges    | Scaffold code, maintain env validation and setup instructions                        |
| Create/select an isolated development project; keep account recovery access | Implement the managed flow integration and document sanitized provider configuration |
| Enter secrets into local env files or the appropriate vendor dashboard      | Write migrations, ownership policies, atomic commands and tests                      |
| Authorize Google OAuth configuration and provide test identities            | Tell you the exact callback/origin values from the actual integration                |
| Review phase evidence before inviting testers or releasing publicly         | Run proof/tests, verify privacy, report limits and record a preview when appropriate |

## 1. Local prerequisites

Have Git, Node.js 24.22.0 (pinned in `.nvmrc`) and npm. A pinned package manifest and lockfile are now present.

Local database development can use the Supabase CLI and a Docker-compatible container runtime. Install these only when starting database work; they are not required to review documentation or build the initial static foundation. See [Supabase local development](https://supabase.com/docs/guides/local-development).

The current database suite uses installed PostgreSQL directly: `npm run test:db`. It downloads nothing and requires no credentials; this sandbox blocked PostgreSQL shared memory, so the SQL suite has not run. See [database tests and staging instructions](database.md). No Supabase CLI dependency was added. The following older optional full-stack workflow requires an already available Supabase CLI/container runtime and is not needed for these schema tests:

```sh
npm exec supabase -- init
npm exec supabase -- start
```

Run `init` once if `supabase/config.toml` does not exist. `start` runs the local stack and can display local keys: keep its output private. These commands do not configure the hosted auth provider or prove its compatibility. Use `npm exec supabase -- stop` when finished. Do not run database reset commands against existing data as a setup shortcut.

## 2. Supabase development/staging project

1. Open the [Supabase dashboard](https://supabase.com/dashboard) using your own account. Create/select an organization and a free project named, for example, `habiting-staging`.
2. Choose a suitable region for the initial testers. Save a strong database password in your password manager; it is separate from app-user passwords and the publishable API key.
3. Record the project reference, project URL and **publishable** API key from the project connection/API settings. Use this project only for the synthetic proof and later staging data. Do not use the daily-streak-counter project.
4. Put the URL and publishable key in your ignored `.env.local` only when the integration code is ready. They map to the placeholders below. Database passwords, secret keys and service-role keys are privileged; never expose them in browser variables.
5. Leave the empty project without personal tracking data until the agent applies reviewed migrations and tests the policies. The executable schema is now versioned in `supabase/migrations`, with a fail-closed trust gate. Follow [the migration guide](database.md) after local SQL verification; do not apply test bootstrap or fixtures to staging.

Publishable keys identify the application, not the user. RLS and validated user identity provide access control. That describes the earlier proposed browser Data API path. The first Google cloud tracker instead uses server-only `pg` access with a restricted RLS role and transaction-local verified identity, with no publishable/browser database key; see [cloud setup](cloud-sync-setup.md). See [Supabase key types](https://supabase.com/docs/guides/getting-started/api-keys).

Migrations now exist. Rehearse them locally and follow [the operator staging procedure](database.md). The agent is not authorized to apply them remotely or expand the read-only MCP connection. Do not blindly paste draft schemas into a dashboard or run remote schema pushes before reviewing the target and changes. Keep schema changes in Git so another developer can reproduce them. See [environment and migration workflow](https://supabase.com/docs/guides/deployment/managing-environments).

## 3. Superseded: managed authentication proof (Descope candidate)

1. Open the [Descope console](https://app.descope.com/) and create/select a dedicated free development project if the available tier fits the proof. Keep production configuration separate later. Record the public project ID; keep management credentials private.
2. Have the agent configure and document a managed email/password signup with verified email, password-then-email-code login, provider-managed recovery, and Google sign-in. Provide exact local/staging origins only once the actual app routes are established. A flow ID is an additional public identifier the implementation may need; the agent must add it to `.env.example` if consumed.
3. Use two test identities and mailboxes you control. Check actual delivery, code expiry/resend limits and recovery. Do not use real sensitive habits during this proof.
4. Have the agent prove that only the approved complete login can authorize API/database access, including a fresh login from a known device. An OTP screen appearing is not enough. Run [the full proof checklist](../engineering/authentication.md).
5. Record flow IDs/configuration versions, approved origins and sanitized results in the repo. If the required enforcement or integration is unavailable/free-tier limited, stop and choose a supported alternative with the owner rather than silently changing the login behavior.

Use the [Descope Next.js guide](https://docs.descope.com/getting-started/nextjs) for the SDK integration. Do not independently enable Supabase Auth as a second password/recovery system while Descope is under evaluation.

## 4. Superseded: Google sign-in through a managed provider

Current Google setup uses Auth.js directly; see [Google sign-in setup](authentication-setup.md). The text below described routing Google through Descope.

The provider may offer a shared Google connection for development. Confirm its restrictions before using it. Your own Google OAuth application is needed when the chosen setup requires your own credentials/branding.

For an owner-controlled connection, create/select a Google Cloud project and configure the OAuth consent/audience settings and a web OAuth client. Keep it in the appropriate testing mode and add the proof users where applicable. Request only identity scopes needed for sign-in (`openid`, email and basic profile), not Gmail, Drive or other account access.

Copy the exact Google callback URI from the **selected auth provider's console** into Google's authorized redirect URIs. This callback often belongs to the provider rather than localhost. Separately configure the auth flow's allowed app return URLs for local/staging. The agent must supply the actual values; do not guess a `/callback` path or reuse Supabase's callback when authenticating through Descope.

Enter Google's client secret in the authentication provider's secure configuration, not a public Next.js variable. Custom domains/branding are optional later work and may require a paid plan. Do not publish the OAuth application publicly just because a vendor tutorial includes that step. See [Descope's Google configuration guide](https://docs.descope.com/auth-methods/oauth/providers/google).

## 5. Prove the provider-to-database connection

Supabase supports selected third-party providers and custom OIDC trust. That does not mean merely creating both accounts connects them. The agent must establish the supported path on the actual available plans and verify issuer/discovery, audience, expiry, role, opaque subject mapping, and completed-login claims.

Use synthetic rows in an isolated database for the proof (a minimal private `auth_probe` remains an option). The versioned application tables can exist with their empty, deny-all trust gate; do not add personal data or enable trust before the proof. Own-row access should work only for the approved complete session; other-user, anonymous and incomplete-login access must fail. Document the working token integration and policy configuration without copying real tokens into Git. Do not build custom token issuance or use service-role bypasses to make the proof appear to pass. See [Supabase third-party auth](https://supabase.com/docs/guides/auth/third-party/overview).

## 6. Environment values

Once code consumes them, copy `.env.example` to the ignored `.env.local` and replace only necessary placeholders. The current template contains only consumed foundation values (APP_ENV, APP_ORIGIN and NEXT_PUBLIC_APP_NAME). The remaining names below are future integration proposals; add them only when the integration code consumes them.

| Proposed variable                    | Value/source                                                        | Handling                                               |
| ------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------ |
| APP_ENV                              | `local` for your machine; separate staging/production configuration | Server configuration; validate it                      |
| APP_ORIGIN                           | Actual local origin, initially proposed as `http://localhost:3000`  | Must match actual app/redirect configuration           |
| NEXT_PUBLIC_APP_NAME                 | `habiting`                                                          | Public branding                                        |
| NEXT_PUBLIC_SUPABASE_URL             | Staging project URL, or local URL when using local stack            | Public; never point previews at production             |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Matching project's publishable key                                  | Public; not authorization by itself                    |
| NEXTAUTH_URL                         | Exact origin of this environment                                    | Must match a Google redirect URI; consumed now         |
| NEXTAUTH_SECRET                      | `openssl rand -base64 32`, unique per environment                   | Secret; `.env.local` or Vercel sensitive variable only |
| GOOGLE_CLIENT_ID                     | Google Cloud OAuth web client ID                                    | Server configuration; consumed now                     |
| GOOGLE_CLIENT_SECRET                 | Google Cloud OAuth web client secret                                | Secret; `.env.local` or Vercel sensitive variable only |

If server-only database/migration/provider-management credentials become necessary, the agent must explain the specific purpose and add placeholder variable names, then have you store actual values in the appropriate secret store. Never put them under `NEXT_PUBLIC_` or paste them into chat. Avoid duplicate/redundant credentials.

## 7. Preview hosting, after the foundation passes

The owner-controlled Hobby team `srihas115-projects` now has the Git-linked `habiting` project. Public main is deployed; the Git-sourced dev Preview is READY and requires Vercel sign-in. See [deployment setup](deployment.md) for verified state and environment configuration.

Use an owner-controlled Vercel account/project connected to `srihas115/habiting`. Check the current plan's usage terms and available protection before selecting it. Configure Preview environment values with staging resources and exact allowed auth return URLs. Verify actual preview access protection; an unlisted URL is not private. Do not attach production data, production payment credentials or an unapproved paid plan.

The initial Production foundation is READY; hosting does not provide the unimplemented account/database workflows. No separate VPS or API-hosting subscription is needed for the proposed stack. Production resources, domain/DNS, verified email delivery and monitoring are later reviewed setup steps; see [costs and deployment strategy](development.md).

## Owner handoff checklist

- [x] Review/approve the stack and first foundation deliverable (owner approved 2026-12-19).
- [ ] Create/select isolated Supabase and candidate auth development projects when the proof begins.
- [ ] Store credentials privately; record only public project identifiers and environment names.
- [ ] Configure Google OAuth test access if the selected connection requires it.
- [ ] Confirm two synthetic test users and successful verification/recovery email delivery.
- [ ] Agent records a passing managed-flow/RLS proof and concrete limitations.
- [ ] Agent records baseline tests/build and a protected preview before the MVP foundation gate closes.

Account creation, environment values and a preview URL alone do not establish a secure multi-user backend. Phase 1 still implements the actual private habit schema, synchronization and cloud persistence after its own approval. This setup guide adds no new phase approval or paid-service authorization.

## Third-party integration setup (new scope)

See [integration architecture and activation gates](../engineering/integrations.md). No provider account is connected by installing the code. The settings catalog is a preview; the WakaTime server adapter is tested with fixtures only.

After managed login and owned habits work, the first live slice needs an owner-controlled WakaTime OAuth app (not a plugin API key), exact callback URLs, required summary scopes, and two consenting test identities. Store the app secret and credential-encryption master key only in server secret storage. The agent will add consumed variable names when OAuth/worker composition exists; `.env.example` intentionally has no unused credential placeholders now. Do not paste tokens, keys, third-party passwords or cookies into chat.

The existing helper accepts a versioned keyring of 32-byte base64 AES keys plus an active key ID; provision/recover/rotate these through the chosen secret manager before saving live tokens. The database stores ciphertext only. RLS migrations and two-user tests must precede any live data import. Integration storage is now included in the third versioned migration; the obsolete design SQL pointer was removed during repository organization. No OAuth/worker commands are implemented or activated.

Schedule jobs only after a durable repository and worker identity exist. Configure provider quota budgets and authenticated scheduler access, then test Sync Now, failure preservation, retry deduplication, token refresh, disconnect/revocation and imported-data deletion. GitHub/Strava need separate registered apps and consent reviews. Fitbit's documentation currently directs new work to Google Health API; follow that path rather than assuming legacy API onboarding. LeetCode/Duolingo stay disabled pending permitted access. Anki requires a separate local-only bridge; never open its port publicly.

## First cloud tracker activation (prepared 2026-12-22)

The owner requested web/phone synchronization and locked habits after sign-out, and approved the pinned PostgreSQL driver/types. The code, separate account-document/receipt migration and local tests are prepared. The read-only staging target is now identified as `habiting-staging` / `bnyycjseuckmczeepyus`. Follow [cloud setup and activation review](cloud-sync-setup.md) for the exact single migration, restricted `habiting_runtime` credential and Preview-only `HABITING_DATABASE_URL` Secret. This path retains Google Auth.js and introduces neither Supabase Auth nor a privileged request key. Remote application is still pending approval; do not apply earlier normalized migrations or expand the old read-only MCP connection to get around it.
