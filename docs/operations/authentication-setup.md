# Google sign-in setup

MVP-22 is Google-only sign-in through [Auth.js](https://next-auth.js.org/) (`next-auth` 4.24.15) with the owner's own Google Cloud OAuth client. On 2026-12-21 the owner replaced the earlier Descope password + email-code flow and asked for Descope to be removed entirely. [ROADMAP](../../ROADMAP.md) records the verified status. The current dev tracker requires sign-in and keeps separate per-account browser history until cloud storage is connected. Older guest history is imported only after explicit confirmation.

## How it works

- `/login` shows **Continue with Google**. Auth.js sends the browser to Google with PKCE, `state` and `prompt=select_account`, requesting only `openid email profile`.
- Google redirects to `<origin>/api/auth/callback/google`. Auth.js exchanges the code, validates Google's ID token, and habiting accepts the account only if Google reports `email_verified: true`.
- The session is an encrypted (JWE) HttpOnly cookie signed with `NEXTAUTH_SECRET`, valid for 30 days. The server reads it for `/habits` and `/api/tracker`. **Log out** (Settings → Danger zone) clears it.
- There is no database adapter yet. The stable Google subject (`sub`) is kept in the session for a later cloud profile; no habit data is attached to the account.
- With no auth variables set, every `/api/auth/*` route returns 503 and `/habits` remains locked. With Google configured and no database setting, tracking remains account-separated in the browser.

The old Descope project `P3NiO4cXup3l6AhcdjpKYpuv3PdQ` and its `habiting-password-email` flow are no longer used by the code. The owner can delete them, and their three public `DESCOPE_*`/`AUTH_ORIGIN` variables, from the Descope console and Vercel.

## Step-by-step setup (owner actions)

Never paste the client secret or `NEXTAUTH_SECRET` into chat, commits, screenshots or issues.

### 1. Create the Google OAuth client (free)

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create a project, for example `habiting-dev`.
2. Go to **Google Auth Platform → Branding** (older consoles: **APIs & Services → OAuth consent screen**). Choose **External**, set the app name `habiting`, a support email and a developer contact email. Save.
3. Under **Audience**, leave the publishing status as **Testing** and add each Google account that should be able to sign in as a **test user**. Up to 100 test users are allowed while testing; publishing for everyone is a later release decision.
4. Under **Data access** (scopes), the defaults `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile` are enough. Do not add other scopes.
5. Go to **Clients → Create client** (older consoles: **Credentials → Create credentials → OAuth client ID**). Choose **Web application**, name it `habiting web`.
6. Under **Authorized JavaScript origins**, add each origin exactly (no trailing slash):
   - `http://127.0.0.1:3000`
   - `https://habiting-git-feat-google-login-srihas115-projects.vercel.app`
   - `https://habiting-git-dev-srihas115-projects.vercel.app`
7. Under **Authorized redirect URIs**, add each origin plus `/api/auth/callback/google`:
   - `http://127.0.0.1:3000/api/auth/callback/google`
   - `https://habiting-git-feat-google-login-srihas115-projects.vercel.app/api/auth/callback/google`
   - `https://habiting-git-dev-srihas115-projects.vercel.app/api/auth/callback/google`
8. Click **Create**. Copy the **Client ID** (ends in `.apps.googleusercontent.com`) and the **Client secret** straight into the places below.

Per-build Vercel URLs (with a random hash) are not registered and cannot sign in. The login page sends visitors to the stable branch origin instead.

### 2. Run it locally

Create an ignored `.env.local` in the repository root:

```dotenv
NEXTAUTH_URL=http://127.0.0.1:3000
NEXTAUTH_SECRET=<output of: openssl rand -base64 32>
GOOGLE_CLIENT_ID=<your client ID>
GOOGLE_CLIENT_SECRET=<your client secret>
```

Then run `npm run dev` and open http://127.0.0.1:3000/login. Use `127.0.0.1`, not `localhost`: the origin must match `NEXTAUTH_URL` and Google's redirect URI exactly.

### 3. Configure a Vercel Preview branch

In Vercel → habiting → **Settings → Environment Variables**, add these four variables for the **Preview** environment, scoped to one **Git branch** (for example `feat/google-login`). Repeat for `dev` with its own origin:

| Name                   | Value                                                                  | Sensitive |
| ---------------------- | ---------------------------------------------------------------------- | --------- |
| `NEXTAUTH_URL`         | `https://habiting-git-feat-google-login-srihas115-projects.vercel.app` | No        |
| `NEXTAUTH_SECRET`      | a new `openssl rand -base64 32` value, different for each branch       | Yes       |
| `GOOGLE_CLIENT_ID`     | the client ID                                                          | No        |
| `GOOGLE_CLIENT_SECRET` | the client secret                                                      | Yes       |

All four are required together; a partial set fails the build and names only the missing variables, never their values. Then redeploy that branch (**Deployments → … → Redeploy**). Do not set these for Production until a production release is approved.

### 4. Test it

1. Open the branch Preview's `/login`. Vercel Deployment Protection asks you to sign in to Vercel first; that is separate from habiting's login.
2. Click **Continue with Google**, choose a test-user account and consent.
3. On current dev, you should land on `/habits`; **Settings → Your account** shows “Signed in with Google as <your email>” (`/account` redirects there). Without a connected database the tracker clearly reports browser-local storage.
4. Reload and reopen the browser: you should still be signed in.
5. In **Settings → Danger zone**, click **Log out…**, then **Sign out**: you return to `/login` with “You’re signed out”, and opening `/habits` or `/account` sends you back to `/login`.
6. Try a Google account that is not a test user: Google blocks it with an “access denied” screen.

## Environment rules

`NEXTAUTH_URL` must be an exact origin: HTTPS outside local development, and only `localhost`/`127.0.0.1` over HTTP. No path, query, credentials or wildcard. `NEXTAUTH_SECRET` must be at least 32 characters. The client ID must have Google's `…apps.googleusercontent.com` form. None of these gets a `NEXT_PUBLIC_` prefix. Keep local, Preview and future production clients/secrets separate.

## Not yet verified

Live Google sign-in has not been run by an agent: it needs the owner's client and Google account. Synthetic browser tests prove the redirect to Google (exact client, callback URI, PKCE S256, state, scopes), forged-callback and forged-cookie rejection, and fail-closed unconfigured endpoints. They do not prove a real Google account round trip, Supabase RLS or cloud isolation.

## Configured dev and sign-out status (2026-12-22)

With the owner's explicit approval, the existing local Google client credentials were transferred to branch-scoped Preview variables for `feat/google-login` and `dev`, each with an independent new `NEXTAUTH_SECRET` and its exact canonical branch origin. OAuth/session secrets use the sensitive type; no values are recorded here. The owner reports Google sign-in succeeds. [PR #6](https://github.com/srihas115/habiting/pull/6) now consolidates Google login, header/account sign-out and the tracker into dev. Its Preview is READY/protected, and native Chrome visibly renders **Continue with Google** at [dev login](https://habiting-git-dev-srihas115-projects.vercel.app/login). Main/Production are unchanged.

Sign-in returns to `/habits`. **Sign out** is in the tracker header and account page: it locks displayed records, calls Auth.js, confirms an empty session and locks other tabs. Failures keep the view locked with a retry. Direct visits and API writes require a session. It signs out this browser, not other devices or Google's other applications. Auth.js/stateless-cookie and unencrypted local-cache limits are recorded in [security](../engineering/security.md).

Without `HABITING_DATABASE_URL`, authenticated discovery supplies an opaque namespace/server time; each Google identity gets separate browser history and every local save rechecks its session. No habit payload is sent to the server in that mode. Older guest archives require explicit import and remain intact. Cloud code is merged but inactive: [cloud setup](cloud-sync-setup.md) records the still-unapproved staging migration/restricted credential, dev-only Secret and later explicit local-cache import. The old Google feature Preview is retained for history export, not active feature development.

Actual Auth.js session/cookie behavior is verified with synthetic browser sessions and unit tests. Hosted cloud sync and an agent-run live Google-account round trip remain unverified; see [testing evidence](../engineering/testing.md) and [deployment](deployment.md).
