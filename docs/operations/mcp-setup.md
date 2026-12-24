# Connect AI tools to habiting

habiting exposes an authenticated MCP endpoint at **`https://habiting.vercel.app/api/mcp`** after this change is deployed. It reads the same Google-account cloud document as the web app and submits changes through the same commands, restricted PostgreSQL login, RLS and durable retry receipts. Browser-only history is unavailable to MCP until explicitly imported into cloud storage.

## What AI tools can do

| Tool                    | Purpose                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `get_today_summary`     | Read a local date’s habits, IDs, counts, dated targets and proportional score.             |
| `get_progress_overview` | Read 1–60 days of per-habit progress and quit states, current/best streaks and milestones. |
| `log_habit`             | Add or subtract one, bounded by the dated target.                                          |
| `create_habit`          | Add a checkbox or counter starting today at zero.                                          |
| `create_quit`           | Start automatic or daily check-in quit tracking.                                           |
| `check_in_quit`         | Confirm or undo today’s/yesterday’s daily check-in.                                        |

There are no delete, purge, reset, export-all or arbitrary database tools. Tool annotations identify reads. Write descriptions instruct clients to ask first, but consent enforcement belongs to the client: annotations are not an authorization boundary. Choose only clients you trust with habit and quit details.

Try: “Review my last two weeks. Which habits improved?”, “How are my quit check-ins going?” or “Log one page for Reading today.” Writes require an explicit date/`expectedToday` obtained from a read tool and a new UUID `requestId`. Retry the exact same action with the same UUID and arguments, even across midnight; a different action needs a new UUID. Ambiguous habit names are rejected; use the returned ID. For checkboxes, also pass the read result’s `progressVersion` as `expectedVersion`; the command sets the requested state and checks that version.

## Clients supporting bearer authentication

1. Sign in to the intended habiting environment with Google and initialize its cloud tracker/timezone.
2. Open **Settings → AI & MCP**. Copy the MCP URL and token into the client’s private connection/secret settings.
3. Select **Streamable HTTP** and set `Authorization: Bearer <token>`. Do not paste tokens into a conversation, repository, URL or screenshot.
4. Discover tools, then make a read-only call before approving writes.

The token reuses the existing mobile credential: it expires after 30 days and grants full account tracker access, including the broader mobile API. It is not restricted to these six tools or read-only access. Signing out of the website does not revoke issued tokens; per-client scopes, individual revocation and a token-management UI are not implemented. Rotation of the server session secret invalidates every mobile token and web session in that environment, so it is an operator-wide action, not a disconnect button. Delete saved credentials from clients you stop using. A read-only client toggle does not narrow the credential’s authority.

The protected `dev` Preview has an additional Vercel access gate. A valid app token does not bypass it. Production and dev tokens/data are separate; copy the URL and token from the same environment. No deployment protection settings are changed by this feature.

For Codex, a user-managed configuration can reference a secret environment variable:

```toml
[mcp_servers.habiting]
url = "https://habiting.vercel.app/api/mcp"
bearer_token_env_var = "HABITING_MCP_TOKEN"
```

## Clients using stdio

An optional Node bridge needs no additional npm packages. Run it with Node 24 and these private client-environment values:

- `HABITING_MCP_URL`: your HTTPS `/api/mcp` URL (defaults to Production).
- `HABITING_MCP_TOKEN`: the copied token, supplied by the client’s secret manager/environment.

```json
{
  "mcpServers": {
    "habiting": {
      "command": "node",
      "args": ["/absolute/path/to/habiting/scripts/mcp-stdio.mjs"]
    }
  }
}
```

The launched process must inherit both variables. A private, ignored environment file is another option: use Node arguments `--env-file=/absolute/path/to/.env.mcp.local` before the script path. Never commit that file. The bridge refuses insecure remote URLs, URL credentials/query strings and redirects, times out requests, caps input at 64 KiB and emits only JSON-RPC on stdout. It does not store tracker data or retry writes automatically.

## ChatGPT connection

ChatGPT’s custom MCP UI supports OAuth or no authentication; it does **not** provide the arbitrary bearer-header configuration used above. Do not choose “No authentication” for the public habiting endpoint: it correctly rejects unauthenticated requests. See [OpenAI’s custom MCP guide](https://developers.openai.com/api/docs/guides/custom-mcp-server).

A private connection can use OpenAI’s [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) with the stdio bridge. The tunnel carries requests to the bridge, which supplies your habiting token to the app. The tunnel must be associated with the intended ChatGPT workspace and restricted to its intended user; every allowed caller of that bridge acts as the one account whose token it holds. This is a personal connection, not a multiuser authorization server.

Setup still requires an eligible ChatGPT/Platform account, tunnel permissions, the supported `tunnel-client` binary, a tunnel runtime credential and a running host. Follow the linked guide and current CLI help; configure its stdio command to launch the bridge with the private environment above. Select that tunnel when adding the custom MCP connection in ChatGPT, install it and test a read tool. The bridge supplies app authentication; tunnel access protects the local stdio side. Keep the client running for chats to work. The owner subsequently approved free-only tunnel setup. A personal tunnel has been created and associated with the personal organization/workspace; the official tunnel-client 0.0.23 macOS ARM64 binary was checked against the release digest and installed at `~/.local/bin/tunnel-client`. A local ignored profile exists under `.habiting-local/profiles/habiting.yaml`, referencing private credential files rather than embedding secrets. The local-only `.habiting-local/save-secrets.py` helper accepts the tunnel runtime key and Production MCP token with hidden input, validates their shapes, and writes owner-only ignored `.env.mcp-tunnel-key` and `.env.mcp.local` files without overwriting existing credentials. Run it from the repository with `python3 .habiting-local/save-secrets.py`; never send either secret in chat. The prepared runtime-key form permits only Tunnels Read + Use, with model endpoints disabled. Runtime-key creation/secure local entry and a running verified ChatGPT connection remain pending; no paid service or end-to-end ChatGPT success is claimed.

A direct hosted “Connect with Google” flow would instead require a maintained OAuth 2.1 authorization server, protected-resource metadata, resource/audience-bound tokens, consent, PKCE, refresh/revocation and a Google-identity binding. The app’s Google login session is not such a server. That integration is pending, rather than implemented with custom session/token infrastructure.

## Protocol and verification

The implementation follows the official [MCP specification](https://modelcontextprotocol.io/): current `2026-07-28` per-request metadata/discovery, mirrored-header validation and complete results, plus legacy `2025-11-25`, `2025-06-18` and `2025-03-26` initialization. It uses stateless Streamable HTTP with JSON responses, authenticated GET/DELETE returning 405, origin checks, private no-store responses and 64 KiB request limits. Legacy HTTP+SSE (`2024-11-05`), subscriptions, resources, prompts and task extensions are not implemented. This is a small protocol implementation using existing dependencies, not an adoption of Next.js’s internal bundled MCP SDK.

Run `npm run check`, `npm run test:mcp` and the Playwright MCP case. API tests use synthetic verified tokens and a mocked repository with actual domain commands; the bridge tests use a disposable loopback HTTP server. These do not prove hosted RLS or ChatGPT interoperability. Live acceptance requires listing tools and reading the intended account through a real client, rejecting a second account’s access, and confirming one approved write appears in the web app exactly once after a retry.
