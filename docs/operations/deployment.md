# Main and dev deployments

Setup recorded 2026-12-19. The owner approved public main, a protected dev Preview, initial preservation of `chore/rename-habiting`, and free services only. After both branches were aligned, the owner requested deletion of the fully merged source branch; that cleanup is complete. Main publishes the foundation demonstration. The browser-local daily tracker is now merged into dev from `feat/local-habit-tracker`; cloud accounts, database persistence and live integrations remain unimplemented.

## Repository and hosting

| Setting               | Verified value                                                                                                                          |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Repository            | https://github.com/srihas115/habiting                                                                                                   |
| Official branch       | `main`                                                                                                                                  |
| Development branch    | `dev`, initially created at the same merge as main                                                                                      |
| Source history        | Merged history retained in `main`/`dev`; obsolete source branch deleted at the owner's request                                          |
| Initial publication   | [PR #1](https://github.com/srihas115/habiting/pull/1), merged normally as `ffc7a02293d8da8e6aa8231a02780e2dc540b4cc`                    |
| Vercel team           | `srihas115-projects` / `team_XUzzJr1KBKS1WSv7hpmbZEZt`                                                                                  |
| Plan                  | Hobby, verified through authenticated deployment context                                                                                |
| Project               | `habiting` / `prj_AFWY2hOY3KZG50Euj9HngBVBeoUV`                                                                                         |
| Git production branch | `main`, verified from project settings                                                                                                  |
| Build                 | Next.js, repository root, Node `24.x`, `npm ci`, `npm run build`, default output                                                        |
| Production            | https://habiting.vercel.app — initial deployment READY and public HTTP 200                                                              |
| Dev Preview           | https://habiting-git-dev-srihas115-projects.vercel.app — Git-sourced Preview READY; unauthenticated requests redirect to Vercel sign-in |
| Protection            | Vercel Authentication, `all_except_custom_domains` (Standard Protection)                                                                |

One project handles Production and Preview. TextFitAI was inspected as a reference and left unchanged. No paid plan, trial, domain purchase, custom environment, database, auth service or payment product was activated. Other pre-existing local branches were retained. The release used no force push, reset or rebase. The subsequent source-branch deletion removed only its refs, after confirming all commits were merged.

## Access and environment separation

[Standard Protection](https://vercel.com/docs/deployment-protection#standard-protection) leaves production domains public and protects Preview URLs, including the stable dev alias. Generated deployment URLs can also require Vercel login. This is hosting protection, not implemented application authentication or proof of database isolation.

| Key                    | Production                    | Preview                                                                   |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_NAME` | `habiting`                    | `habiting`                                                                |
| `APP_ENV`              | `production`                  | `staging`                                                                 |
| `APP_ORIGIN`           | `https://habiting.vercel.app` | `https://habiting-git-dev-srihas115-projects.vercel.app`, scoped to `dev` |

These values are ordinary public configuration. No credentials are needed by the current demonstration. The `dev` origin override does not apply to every branch. On Vercel staging previews, an unset `APP_ORIGIN` now derives from `https://` plus the exact generated `VERCEL_URL`, restricted to a valid single-label `*.vercel.app` hostname. This fallback requires `VERCEL=1`, `VERCEL_ENV=preview` and `APP_ENV=staging`; explicit origins always take precedence, including invalid ones that must still fail validation. Production and non-Vercel staging still require explicit origins. This fixes branch-preview builds without changing hosted settings, secrets, OAuth callback registrations or access protection. Before adding auth flows, register the exact intended callbacks separately; origin inference is not an OAuth allowlist. See [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables). Add separated staging/production resources only when the backend work is authorized. Never share production credentials, datasets or wildcard OAuth callbacks with Previews.

## Daily workflow

1. Start a short feature branch from updated `dev`.
2. Open a PR into `dev`. Require passing verification checks by review discipline, inspect the diff, and validate the Preview.
3. Merge into `dev`; its branch alias follows the latest successful dev deployment.
4. When a release is approved, open a `dev` → `main` PR. Check its exact head, CI and Preview before merging. Main pushes trigger Production.
5. Bring main-only fixes and release merge history back into `dev` through a reviewed merge or a fast-forward when possible. Never reset either branch to hide divergence.

The existing GitHub Actions workflow verifies pushes and PRs. Vercel's Git integration builds deployments independently; CI is not a hard deployment gate. No GitHub branch protection/rulesets or paid Deployment Checks were enabled. Agree on enforcement separately before inviting contributors. Never run a dev deployment with `--prod` or change the production branch to dev.

## Deployment verification and recovery

Feature-branch repair verified 2026-12-20: `99e2bff` builds successfully as Preview deployment `dpl_6ygpk8FmkmigntZYTr8x799ey1Ky`, at `https://habiting-rdfz5fbjq-srihas115-projects.vercel.app`. It is READY; an unauthenticated HEAD request returned HTTP 302 to host `vercel.com`. [Hosted CI](https://github.com/srihas115/habiting/actions/runs/50651294765) passed app, SQL and browser checks for the same commit. This verifies the feature Preview only; it does not update main/dev deployments or apply staging SQL.

The initial Production deployment is `dpl_GVpsW9naesyvvRx2HnKNwTmk8N8f` from main commit `ffc7a02`. Its build completed READY, its assigned production alias matches the project, and an unauthenticated request to the official origin returned HTTP 200. The merged commit's [hosted verification](https://github.com/srihas115/habiting/actions/runs/50555786733) passed. The first Git-triggered dev Preview is `dpl_B2LVqmCQXUMyU51s1LsibkW57SzX`, from commit `41a6e6ba4cd92bd2956899323851065764121602`, READY with the stable dev alias and Preview target (`null` in the REST response). Its [hosted verification](https://github.com/srihas115/habiting/actions/runs/50556511754) passed. An unauthenticated dev request returned HTTP 302 to `https://vercel.com/sso-api`. Production `/` and `/settings/integrations` returned HTTP 200 with expected page titles/content. Initial dev build logs show the correct branch/commit and a successful Next.js build; npm emitted a non-blocking platform `cache-dir` configuration warning.

Before reporting a release complete, inspect team/project, branch, SHA, target, READY state and alias assignment. Check `/` and `/settings/integrations` on Production. An unauthenticated dev request must continue to require Vercel authentication; use your signed-in Vercel account to review it. Do not publish a bypass secret or persistent share link merely to test protection.

A new project's first deployment may be Production even if requested from another branch. Bootstrap main first; never assume a first dev deployment is isolated. The direct deployment API rejects `target: "preview"`; its [documentation](https://vercel.com/docs/rest-api/deployments/create-a-new-deployment) describes an omitted target as Preview. Automatic approval review blocked that route during setup over target ambiguity. No direct API dev deployment was created; use the verified Git integration instead.

Rollback requires a known-good prior Production deployment verified against the intended commit/configuration. Do not reset Git history. There is no older verified habiting production baseline before this setup. A 15-minute Production error/fatal runtime-log query returned no matching records, and the project has no log drains. No external monitoring was provisioned; these initial checks do not establish ongoing runtime health.

## Agent tooling

Following [Vercel's onboarding guide](https://vercel.com/get-started.md?user=srihas):

- Vercel CLI was updated from `55.0.0` to the verified current official version `69.5.1`; `vercel --version` and `vercel whoami` confirm it is authenticated as `srihas`.
- The Vercel plugin `0.54.1` is already globally installed/enabled, with deployment guidance and its status command present. No duplicate standalone skills pack was installed. The CLI plugin-helper dry run could not inspect the Codex catalog; the existing global installation was instead verified through Plugin Management and its installed manifest/command files.
- The user-wide Codex MCP entry `vercel` is enabled at exactly `https://mcp.vercel.com`, using streamable HTTP. Browser OAuth completed successfully, and `codex mcp list` reports `o_auth`. The entry is maintained in `~/.codex/config.toml`; unrelated MCP entries were preserved.
- Authenticated team listing and documentation search succeeded through the existing session's Vercel connector. A newly added standalone MCP server may require a new Codex session to expose its tools here; its tools have not been independently called from this running session.
- The local CLI is not yet linked through a `.vercel/project.json`. For future project commands, explicitly select the team/project and link only when necessary. Keep human confirmation for MCP mutations; this setup does not relax the current session's approval controls.

For future sign-in, complete browser approval yourself; never paste access tokens or passwords into chat. Record actual state rather than assuming a cached handoff means access still works.

## Local tracker feature Preview (2026-12-21)

[PR #4](https://github.com/srihas115/habiting/pull/4) targets dev from `feat/local-habit-tracker`. Commit `b72b87e9e2748587fc9691390efb44c7b2331baa` built READY as Preview deployment `dpl_3CZJPn2uoskVpkkwJxh3niMe769n`, with no Production target. Its assigned stable branch alias is [the working tracker](https://habiting-git-feat-local-habit-tracker-srihas115-projects.vercel.app/habits). An unauthenticated HEAD request to that `/habits` URL returned HTTP 302 with redirect host `vercel.com`; no bypass or access setting change was used. Local verification passes (79 unit tests, 27 browser tests and app checks); hosted CI is recorded separately in the testing guide.

Use that stable alias consistently: local records belong to the exact browser/site origin. Generated per-deployment URLs, localhost, dev and main have separate storage. Export from Profile before switching URLs/devices, then restore with explicit confirmation. This feature Preview requires the owner's existing Vercel sign-in but no application account/backend configuration. At initial feature publication, main/dev and staging Supabase were unchanged; the dev merge is recorded below. A feature Preview is not a public release or cloud persistence.

The subsequent `82d3ede3f4530c8ef62b75a4380398c64b243b8c` documentation/CI correction also built READY as `dpl_HUmXwu5zM5zuKKn3QVqxgdMMZkFv`; the same stable tracker alias is assigned. Corrected GitHub CI separately stops before tests because Node 24.22.0 is not preinstalled on that runner; no runtime was installed by the corrected workflow. Preview readiness and local tests do not override that explicit CI blocker. See [testing correction and exact run](../engineering/testing.md#ci-installation-correction).

## Tracker merge into dev (2026-12-21 local date)

After the local tracker handoff and explicit disclosure of CI's missing-runtime blocker, the owner authorized necessary merges and pushes. [PR #4](https://github.com/srihas115/habiting/pull/4) merged normally into dev at `d8b4992da44a40198260fa0a85d816d9182ec8de` (GitHub UTC timestamp 2026-12-22T02:29:45Z). No administrator bypass, force push or protection change was used. The merged tree exactly matches the verified feature head `b425fd5`; local dev was fast-forwarded to the merge.

Vercel's Git integration built that dev merge READY as `dpl_Dx7ZkJ9UBHHixJRi4LmoWY6C1yvR`, with Preview target and assigned stable alias [dev tracker](https://habiting-git-dev-srihas115-projects.vercel.app/habits). An unauthenticated HEAD to its `/habits` URL returned HTTP 302 with redirect host `vercel.com`. [Post-merge CI](https://github.com/srihas115/habiting/actions/runs/50954458998) remains blocked at the preinstalled-runtime check; it does not replace the previously passing local 79-unit/27-browser/build evidence.

The feature branch and its stable tracker URL are retained so existing browser-local history remains accessible. Keep using the origin where records were created, or export from Profile and explicitly restore at dev before changing URLs. Main stays on its existing release; no remote database migration, credentials, OAuth grants, extra installation or paid service was involved. A later main release remains separate from this dev merge.

## Email login feature Preview (2026-12-21 local date)

[PR #5](https://github.com/srihas115/habiting/pull/5) targets dev from `feat/email-login`. It implements the owner's corrected password/email-code session scope; Google is deferred. Vercel assigned `habiting-git-feat-email-login-srihas115-projects.vercel.app` as its stable alias. Public `DESCOPE_PROJECT_ID`, `DESCOPE_FLOW_ID` and exact `AUTH_ORIGIN` values are scoped only to this feature branch's Preview environment. No secret/management key, production setting or main/dev auth setting was changed. A follow-up deployment must consume these values before reporting the configured app READY.

The [managed auth setup](authentication-setup.md) records provider changes and live-proof limits. The ordinary local tracker remains on dev and its earlier feature alias; do not move local data by changing URLs without export/restore. Main remains its prior release. No Supabase migration/trust activation or paid service is involved; GitHub CI's missing preinstalled runtime remains separately blocked.

Email feature verification: `f8e93bb9ce2227315efb68c7f6de47dcd2d596f2` built READY as `dpl_76sC64ECMUzfYjiJsduHwjurTcfH` after the three public settings were added. An unauthenticated HEAD to the stable `/login` alias returned HTTP 302 to `vercel.com`. [PR #5](https://github.com/srihas115/habiting/pull/5) then merged normally into dev as `de31f89b457aadbfc42ffcee21a91456b1da8e56` under the owner's necessary-setup/merge authorization. The same three public values are separately scoped to dev, with `AUTH_ORIGIN=https://habiting-git-dev-srihas115-projects.vercel.app`. Local dev was fast-forwarded; the merged tree matches the reviewed feature head exactly. Dev login deployment is READY/protected; main is unchanged. [Post-merge CI](https://github.com/srihas115/habiting/actions/runs/50961820577) retains the known preinstalled-runtime blocker.

Dev merge deployment `dpl_7mjLws8KWA5vTXRYLTroDmupbCL9` reached READY with the assigned dev alias. The app's [email sign-in](https://habiting-git-dev-srihas115-projects.vercel.app/login) remains protected by Vercel (unauthenticated HEAD 302 to `vercel.com`). The app's first actual signup/email-code/session proof is for the owner to complete using their own mailbox; no account credentials were entered by the agent. This does not activate Supabase trust or cloud habit storage.

## Google sign-in feature Preview (2026-12-21 local date)

`feat/google-login` (head `16ed07f`) replaces Descope with Google-only Auth.js sign-in. Vercel reported its Preview build successful ([deployment](https://vercel.com/srihas115-projects/habiting/4R2kpSoZziujUMLqpnuQKes2m9gi)); the stable alias `https://habiting-git-feat-google-login-srihas115-projects.vercel.app` returns 302 to Vercel sign-in without authentication. At that initial deployment, Google variables were not yet set. The subsequent configured rebuild is recorded below; see [Google sign-in setup](authentication-setup.md). The old `DESCOPE_*`/`AUTH_ORIGIN` Preview variables are now unused. [CI run 50977457928](https://github.com/srihas115/habiting/actions/runs/50977457928) stops at the same missing preinstalled Node 24.22.0 prerequisite; no tests ran there.

## Google Preview environment configuration (2026-12-22)

The owner explicitly approved uploading the existing Google client credentials from ignored `.env.local`, setting a new independent `NEXTAUTH_SECRET` per branch, and redeploying the Google feature Preview. Vercel MCP created and subsequently listed all four keys (`NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) for Preview on each of `feat/google-login` and `dev`. Each URL is its exact stable branch origin; both secrets use the sensitive type, and the client ID is encrypted. No values are recorded here. Local configuration passed the application's validator. Local files and Production variables were unchanged; obsolete Descope variables were retained because dev still runs the older code.

Vercel CLI explicitly redeployed the existing feature deployment with `--environment preview`. Commit `938a72c5ba4bae1c59221444dd5188dd6f7f7752` rebuilt READY as [deployment `dpl_93uhasQ93MxyoVFiio9Zqmn3ZyJh`](https://vercel.com/srihas115-projects/habiting/93uhasQ93MxyoVFiio9Zqmn3ZyJh), with Preview target and stable alias [Google sign-in Preview](https://habiting-git-feat-google-login-srihas115-projects.vercel.app/login). Unauthenticated HEAD returned HTTP 302 to `vercel.com`; no protection bypass was created. Dev was not redeployed or merged: its Google configuration is ready for a future code merge.

Build readiness and variable metadata do not prove real Google sign-in. Google Console redirect registrations, test-user access, successful callback, session persistence and sign-out still need the owner's live test. Supabase trust and cloud storage remain unimplemented. No app code changed or app test suite reran for this configuration task.

## Cloud tracker preparation before consolidation (2026-12-22)

`feat/cloud-sync` contains the locally verified account-document sync, authenticated tracker/API and header sign-out changes. The owner confirmed Google sign-in works on the existing protected feature URL. At that preparation handoff, no cloud code had been pushed/deployed, no remote SQL or app credential was created, and no cloud secret was saved. Source consolidation is now recorded below; database activation remains pending. The concrete next proposal is the separate migration/restricted connection on existing Free-plan `habiting-staging` (`bnyycjseuckmczeepyus`), followed by publishing the reviewed source to `feat/google-login` and rebuilding its existing protected stable alias. See [activation review](cloud-sync-setup.md); no dev/main/Production release or other migration scope is included.

## Owner-authorized dev consolidation candidate

The owner requested merging the outstanding features into dev and fewer branches for small work. Tracker/email/funding branches were already fully merged; the candidate combines Google-only login, complete browser sign-out, prepared cloud code, Android-first/iOS-next roadmap entries and updated setup evidence. Since the database is not configured, authenticated account-local tracking stays usable and clearly labeled, with explicit legacy import and no habit payloads sent to the server. Existing dev Google variables were verified by key/type/branch metadata; no secret value was read.

The merge candidate passes app checks with 101 unit tests and 48 browser cases (one unconfigured case skipped). Cloud repository/migration verification remains 609 SQL assertions plus 7 real disposable PostgreSQL tests. The hosted CI preinstalled-Node blocker is known and remains separate. No remote SQL/credential/Production change is part of this source merge. Actual PR/merge/deployment and safe branch-cleanup results will be recorded after execution.

## Completed feature consolidation into dev (2026-12-22)

The owner requested all feature work merged into dev. [PR #6](https://github.com/srihas115/habiting/pull/6) merged normally at `7dbba9272548d799cdae8b802ed1437e6832b7d9` (2026-12-22T08:46:32Z). No administrator bypass, force push or history rewrite was used. Local dev was fast-forwarded; its application tree exactly matches tested feature head `3922867345d097c36676b73c3f871b44e99fd72e`. Tracker/email/funding branches were already included, and ancestry checks confirmed all feature refs are contained in merged dev.

Vercel's Git integration built the dev merge READY as [deployment `dpl_4CTW5wqv6sXhifZdv6NszCYKZ9uM`](https://vercel.com/srihas115-projects/habiting/4CTW5wqv6sXhifZdv6NszCYKZ9uM), with Preview target and the stable dev alias verified through alias metadata. Unauthenticated `/login` HEAD returns 302 to `vercel.com`; native Chrome with the existing Vercel login visibly renders **Continue with Google** and the new sign-out/storage explanation. No protection bypass or live Google-account sign-in was performed by the agent. Existing dev Google variables were reused unchanged.

The merged code keeps tracking usable without a database: habits are account-separated in browser storage, every save first verifies the session, and the UI explicitly says cloud sync is not connected. Old guest records require explicit import, and backups/restores retain dated history. Sign-out locking is covered by actual Auth.js/browser tests. Remote database migration/login/Secret activation remains pending and should target dev when authorized; main/Production remain unchanged.

Local verification passes 101 unit tests and 48 Playwright cases (one unconfigured-auth case skipped), format/lint/types/build, and the existing 609 SQL assertions plus 7 real PostgreSQL integration tests. [Post-merge CI](https://github.com/srihas115/habiting/actions/runs/51014275184) was inspected and stops at the pinned Node 24.22.0 preinstallation check; this is not a hosted app-test pass.

Completed cloud/email/funding remote refs and all local feature branches were deleted only after ancestry verification. Local branches are main/dev; remote `feat/local-habit-tracker` and `feat/google-login` remain solely to preserve existing history-export origins. Both older URLs still return unauthenticated 302 to Vercel; no deployments or browser records were deleted/repointed. Keeping these origins reachable is not an indefinite retention guarantee: export before moving, and review [Vercel retention](https://vercel.com/docs/deployment-retention) before future cleanup. Future small approved changes may go directly to dev after checks, per the owner's preference.

## Owner-authorized main consolidation and MCP (2026-12-23)

The owner explicitly requested all previous dev changes merged into main. Main fast-forwarded from `955fe5a` to MCP implementation commit `79cc4e9`, which includes prior dev head `57f2c0a` and every mobile bridge, native-source and preset commit. Source histories are preserved; no force push, branch deletion, database migration or access-protection change is part of the consolidation. Local verification: format/lint/types and 179 unit tests pass; both bridge tests pass; webpack production build passes. Installed-Chrome full run passes 69 cases, skips the intentionally unconfigured-auth case and finds one stale landing-link test; that corrected case passes separately. Default local Turbopack remains blocked by CSS-worker port permissions. Earlier native builds are historical; Android/live native sync remain unverified. Git push and hosted deployment status are recorded after publication, not inferred from these local checks.

Publication evidence: `main` and `dev` were pushed atomically to `2800112f4f5fc32e46596f5f85f7776f92d82689`, and the working tree was clean. Production [deployment `dpl_Dubx1rAiAzpueH4wjiu5JMMopRVs`](https://vercel.com/srihas115-projects/habiting/Dubx1rAiAzpueH4wjiu5JMMopRVs) reached READY for that exact main commit. An unauthenticated request to `https://habiting.vercel.app/api/mcp` returned HTTP 401 with private no-store caching and a Bearer challenge. This proves the deployed endpoint denies anonymous access; authenticated hosted MCP reads/writes and a ChatGPT call remain unverified. Dev Preview was building when Production readiness was checked. The subsequent documentation-only commit records this observed deployment; it is not a separate claim that a later deployment is already ready.

## Habits activity chart main merge (2026-12-23)

At the owner's request, main fast-forwarded from `082cc0e` to `34e9a01`, preserving the exact verified habits-chart application tree. The merge includes the chart implementation, tests and associated documentation only; no Android setup/build fixes, native chart, database migration, credential or protection change is included. The independent Android worktree remains on `fix/android-local-run` with its local edits intact. Local chart evidence: 185 unit tests, 74 browser cases with one configuration-specific skip, format/lint/types, webpack build and reviewed phone/desktop screenshots. Default Turbopack's isolated-worktree dependency-symlink limitation remains documented. Publication and hosted readiness must be checked separately; they are not inferred from the merge.

## Shared brand icons dev verification and main merge (2026-12-25)

The owner requested pushing/checking dev before merging into main. `git push origin dev` reports up to date at `3c007557a74c39e13ba5e02a17af61c3a1906e73`, containing the restaurant (`059a520`) and gym (`3c00755`) additions. Vercel Preview [deployment `dpl_H9yDSLH5rsrxAw3diiuYe2yiwtmW`](https://vercel.com/srihas115-projects/habiting/H9yDSLH5rsrxAw3diiuYe2yiwtmW) is READY for that exact SHA, and authenticated alias metadata confirms the stable dev URL points to it. Authorized Vercel fetches of `/icons/gyms/planet-fitness.png` and `/icons/restaurants/kfc.png` return HTTP 200 with `image/png` and the expected 1,063/2,971-byte sizes. No sharing link or protection change was created. This confirms deployed source/assets; a real Google-account picker session was not exercised.

Main's prior head `c0cc35f57014519af1bf8866811578acd65657d5` has independent history. The normal merge preserves that history, its production changes and its existing documentation. The merged application, public assets, tests, package files and framework/CI configuration match the tested dev versions exactly. Local evidence for that application: 182 unit tests, eight icon browser tests, formatting/lint/TypeScript and webpack build pass. [Hosted CI run 51778497684](https://github.com/srihas115/habiting/actions/runs/51778497684) instead fails at “Select preinstalled pinned Node”; install/build/test steps are skipped. No test-gate bypass, runtime installation, new dependency, database operation or credential/protection change is included. Production deployment readiness must be checked independently against the resulting main merge commit.
