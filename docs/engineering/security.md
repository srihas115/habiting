# Security model

Versioned migrations implement storage constraints, RLS and least-privilege table/function grants; they have not been applied remotely. The disposable local suite now passes with process permissions: 609 SQL assertions and 7 cloud repository integration tests. The [database guide](../operations/database.md) records the fail-closed trust gate, synthetic tests and application procedure. End-to-end protections below remain requirements: the live authentication/authorization proof is still a Phase 1 MVP prerequisite.

## Authentication and authorization

Use managed authentication SDKs for identity verification, Google, email/password, recovery, session refresh and revocation. App-private requests require the approved complete-login assurance, not just an arbitrary provider token. Trust only configured issuer/audience/project and validated tokens; derive user ID from the server-verified identity. Explicit provider-supported linking requires verified identity and recent authentication. Email matching alone never links accounts.

All user-owned tables enable RLS with deny-by-default policies. SELECT/UPDATE/DELETE require current ownership; INSERT/UPDATE also require WITH CHECK. Child records must reference a parent with the same owner through composite foreign keys. Clients cannot alter subject/issuer/roles, target snapshots, mutation receipts, or other trusted metadata directly. Expose narrowly scoped transactional commands and restrict raw-table writes as appropriate. RLS protects reads and commands as well as UI routes.

Normal traffic uses the user's validated database context, never a service role. Restrict administrative credentials to necessary provisioning/support jobs with explicit ownership checks and audit trails. Do not build an unrestricted browse-all-user-habits admin UI. Test views, functions, Realtime, attachments and aggregate endpoints, not only tables.

## Browser and endpoint protections

Use HTTPS and provider-supported secure session handling; prefer secure HttpOnly refresh cookies where supported. Apply SameSite, exact-origin checks and CSRF defenses to cookie-authenticated mutations. Prevent private response caching; clear user-specific client caches on logout/account switch. Enforce redirect allowlists, input length/type bounds, rate limiting and safe rendering. Do not accept raw CSS/HTML from habit colors/icons; accept known tokens and identifiers. Protect counters/check-ins with transactions, uniqueness and idempotency.

Provider token expiry/revocation behavior must be measured. Do not equate deleting browser cookies with revoking remote sessions. Account deletion/identity changes require reauthentication, transactional private-data cleanup and provider-managed account operations. Document retention and backup expiry before production deletion is shipped.

## Sensitive data

Habit names, quit names, private reflections, screenshots, tokens and email addresses stay out of routine logs and general analytics. No session replay by default. Reports/attachments are private, consented and size/type restricted; user receives an ID. Short-lived attachment access requires ownership or restricted support authorization. Never post private feedback to public GitHub issues.

No advertising scripts on private dashboards; no targeting using tracking behavior. No private offline caches in the initial app. Future PWA caches public shell assets only until user-scoped encrypted/cleared storage and conflict handling are deliberately designed. Privacy, security, recovery and export are not Premium features.

## Required evidence

Two separate user sessions must fail cross-account SELECT/INSERT/UPDATE/DELETE, forged-parent references, RPC/aggregate reads, and unauthorized event/attachment operations. Anonymous, expired, incomplete-login and wrong-environment sessions fail private access. Keep sanitized test output in CI; never print raw tokens. Restrict alpha to consenting testers; public multi-user release requires isolation evidence. Production backup/restore rehearsal and retention policy are public-release gates (Phase 4 growth; verify backups before storing important live data).

## Local working-model boundary

MVP-21 runs entirely in the browser. Stored habits/history and JSON backups are sensitive and unencrypted; use a trusted device and keep backups private. Data is not sent to Supabase, providers, logs or a mutation API. This does not implement account authentication or two-user cloud isolation. Storage/backup validation rejects inconsistent references, intervals, snapshots and oversized files; corrupt storage is preserved, and importing requires confirmation before replacement. Same-origin Web Locks coordinate ordinary cooperating tabs, not hostile scripts/extensions. No shared response contains local data. Full server authorization, privacy retention/deletion, OAuth and cloud import remain future gates.

## Superseded password/email-code session slice

The MVP-22 flow must produce both `pwd` and `email` method claims plus a server-set root `habiting_auth_policy=password-email-code-v1`. The server rejects password-only, OTP-only, Google and client-set `nsec` claims, wrong project/kind, mixed subjects and expired/invalid tokens. All verification uses the official backend SDK with the configured project as audience. This is not yet provider-to-Supabase assurance or database isolation proof.

Auth responses use private/no-store and no-referrer. Mutations require an exact configured origin, reject cross-site Fetch Metadata and never trust a supplied user ID. Completion also needs the browser-bound nonce and strict bounded JSON. Tokens are host-only HttpOnly cookies; HTTPS adds Secure and the `__Host-` prefix. Cookie-size limits are checked before reporting a saved login. The client SDK stores no tokens/user profile in localStorage. Ordinary refresh must preserve full-flow assurance; sign-out clears cookies even if remote revocation fails, and explicitly reports that limitation. Already-issued access tokens can remain valid until their short expiry; instant global revocation is not promised.

Do not log passwords, codes, provider errors, tokens or real account payloads. Managed flow delivery/recovery, rate limits and expiry/reuse behavior need live synthetic-user verification. Local habits remain readable by other people using the same browser; signing in does not make that existing local store account-private, and signing out does not delete it.

## Current Google-account tracking

Google-only Auth.js supersedes the password/email-code evaluation above. `/habits` requires its session, and every tracker API request verifies the Auth.js cookie and accepts only an unexpired Google-provider subject. Identity never comes from request JSON or email matching. The cloud repository uses a restricted non-owner/non-superuser/non-BYPASSRLS role, verified TLS and parameterized queries; forced RLS evaluates transaction-local server-verified issuer/subject. Identity columns are not client writable, and other owners' accounts/receipts are denied. No custom token issuance, service-role traffic or browser database credential is used.

Cloud source is merged into dev but database activation remains pending. When the database setting is absent, authenticated discovery returns only a stable opaque cache namespace and server time. The browser keeps validated records in an account-specific local key, verifies the session before each save and aborts on sign-out/account change while awaiting a tab lock. No habit payload is sent to the server in this mode. A configured database failure never silently selects local storage. The namespace is not accepted as cloud authorization. Existing guest archives and later local-to-cloud migration require explicit validated import and preserve original history.

Header/account sign-out immediately locks displayed data, invokes Auth.js cookie removal, confirms an empty session and tells other tabs to lock. Failure leaves the tracker locked with a sign-out retry. It signs out this browser; copied stateless cookies are not centrally revoked, and other devices/Google applications are not globally signed out. Local caches/archives and downloaded backups remain unencrypted device data, outside protection against direct filesystem/browser-storage access. Previously published local-only versions are outside the new route guard.

Local evidence covers actual Auth.js cookie verification/removal, direct-route/API denial, per-account local persistence, cross-tab locking, failed-sign-out recovery, namespace/corruption/quota/backup guards and PostgreSQL ownership/concurrency. Cloud browser requests are mocked; real PostgreSQL tests are separate. Hosted cloud connectivity, actual two-device/cloud isolation, backup/retention/deletion and rate/quota policy remain pre-release work. See [cloud setup](../operations/cloud-sync-setup.md) and [testing](testing.md).

## MCP access

The authenticated MCP endpoint rejects invalid/expired bearers and unrecognized Origin headers, limits streamed request bodies to 64 KiB, validates JSON-RPC/tool schemas and modern header/body metadata, and returns private no-store responses. Identity is bearer-derived and normal account operations retain database RLS. Errors redact driver/credential details. Write request IDs flow to durable receipts; no delete or reset tools are exposed.

The existing mobile bearer used here grants broader full tracker API access for 30 days; tool annotations and client confirmation prompts do not restrict it. Browser sign-out does not revoke it. Per-client scopes/individual revocation are not implemented, so Settings explicitly discloses this. Never put tokens in URLs/chat/logs; the stdio bridge takes them from a private environment and refuses redirects/insecure remote URLs. Any private tunnel must restrict callers: all bridge callers act as its configured account. A direct ChatGPT OAuth connection is pending. See [setup](../operations/mcp-setup.md).

### Tracker storage boundary

When enabled, application encryption protects tracker content from database-only inspection. Account identifiers, request fingerprints, timestamps, revisions and approximate document size remain visible. Server operators with the key and database access can decrypt documents. This does not prevent deletion or replay of older valid ciphertext, or protect exported JSON, client storage or historical backups. The version marker is not a key recovery mechanism. Follow the [coordinated migration procedure](../operations/cloud-sync-setup.md#tracker-encryption-rollout).
