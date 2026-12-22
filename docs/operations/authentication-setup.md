# Email/password and email-code sign-in

MVP-22 is the owner's immediate account scope. Google is deferred. Use official Descope-managed flows and SDKs; [ROADMAP](../../ROADMAP.md) records verified status. Existing local habits remain guest/browser-local and are not moved or isolated by signing in.

## Current provider setup

The owner identified the displayed existing free project `lively-magenta-einstein`, public ID `P3NiO4cXup3l6AhcdjpKYpuv3PdQ`, and requested setup on their behalf. Created `habiting-password-email` from the official password template with these changes: no already-verified email bypass, fresh email OTP after every successful password path, no automatic account merge by an email string, recovery returns to fresh login, and a secured completion claim. Validation and import dry run returned no errors/warnings before creation. The source is [version-controlled JSON](../../config/descope/habiting-password-email.flow.json).

Password authentication is enabled with the existing uppercase/lowercase/number/symbol rules, a 12-character minimum and temporary lock after five failures for five minutes. Email OTP is enabled with a three-minute expiry and built-in delivery. Session settings remain the existing ten-minute session / thirty-day refresh policy. Google remains disabled. No management key, client secret, signing key, real password, code or user record was retrieved or committed. No Supabase change or paid service was made. Approved Domains are restricted to localhost/127.0.0.1, the exact dev/email-feature Preview hosts and the Descope-hosted flow preview. The managed screens have visible field labels and no inert legal links. The [email-login feature Preview](https://habiting-git-feat-email-login-srihas115-projects.vercel.app/login) is READY/protected on `f8e93bb`. All three public configuration values are scoped separately to `feat/email-login` and `dev` Preview branches, each with its own exact stable origin. PR #5 merged into dev as `de31f89`; its deployment is READY/protected. Main auth values were not changed. Live email/session verification remains pending.

[Review the managed flow](https://app.descope.com/flows/builder/habiting-password-email?pid=P3NiO4cXup3l6AhcdjpKYpuv3PdQ). The [provider-hosted flow preview](https://api.descope.com/login/P3NiO4cXup3l6AhcdjpKYpuv3PdQ?flow=habiting-password-email) runs against the actual project and can send email/create accounts; use the habiting app's login page for its own persistent cookies.

## Application configuration

Set all three together in the target environment; none is a credential:

```dotenv
DESCOPE_PROJECT_ID=P3NiO4cXup3l6AhcdjpKYpuv3PdQ
DESCOPE_FLOW_ID=habiting-password-email
AUTH_ORIGIN=http://127.0.0.1:3000
```

Use an exact stable HTTPS origin for a hosted Preview. Do not use per-build URLs or wildcards. Cookies and local habit history are tied to the exact host. Configuration is optional: with all three unset, local habits work and auth endpoints fail closed. Partial/invalid values fail validation without echoing their contents. No privileged SDK management key belongs in the app environment.

Allow only the intended local/Preview hosts in the provider's Approved Domains. Do not enable production login merely by copying Preview configuration. Production release and the full database/auth trust proof remain separate steps. The existing CI runtime prerequisite blocker is unchanged; use installed tools and approved locked auth dependencies only.

## Live acceptance still required

Use an account/mailbox you control. Verify signup, password login followed by the emailed code even on a known browser, wrong/expired/reused code and resend behavior. Verify password-only and standalone-code tokens are refused, and the completed session contains the trusted root policy and both method claims. Do not copy real tokens/codes to chat or logs.

Reload and reopen the browser: the account page should restore or renew the session without another code while refresh is valid. Test an expired/revoked refresh, sign-out and failed revocation, and recovery returning to fresh two-step login. Provider rate/delivery limits and actual token/revocation behavior must be recorded rather than assumed. Synthetic handler/SDK tests and flow graph checks do not prove these live cases or Supabase isolation.
