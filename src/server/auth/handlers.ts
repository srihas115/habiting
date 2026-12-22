import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AuthConfiguration } from "@/config/auth";
import type { AuthProvider, SessionBundle } from "./provider";

export const AUTH_COOKIES = {
  session: "habiting_session",
  refresh: "habiting_refresh",
  state: "habiting_login_state",
} as const;
export function authCookieNames(secure: boolean) {
  return Object.fromEntries(
    Object.entries(AUTH_COOKIES).map(([key, value]) => [
      key,
      secure ? `__Host-${value}` : value,
    ]),
  ) as Record<keyof typeof AUTH_COOKIES, string>;
}
const noStore = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
};
const completion = z.strictObject({
  nonce: z.string().min(20).max(64),
  sessionToken: z.string().min(1).max(8192),
  refreshToken: z.string().min(1).max(8192),
});
type Dependencies = {
  config: AuthConfiguration | null;
  provider: () => AuthProvider;
  nonce?: () => string;
  now?: () => number;
};

async function boundedJson(request: NextRequest) {
  if (
    !request.body ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    throw new Error();
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = "";
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 20_000) {
        await reader.cancel();
        throw new Error();
      }
      raw += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

/** Provider-issued tokens only: finishing a screen never authenticates the browser. */
export function authHandlers({
  config,
  provider,
  nonce = () => crypto.randomUUID(),
  now = () => Date.now(),
}: Dependencies) {
  const names = authCookieNames(config?.secure ?? true);
  const options = {
    httpOnly: true,
    secure: config?.secure ?? true,
    sameSite: "lax" as const,
    path: "/",
  };
  const json = (body: object, status = 200) =>
    NextResponse.json(body, { status, headers: noStore });
  const unavailable = () =>
    json({ error: "Email sign-in is not configured yet." }, 503);
  function sameOrigin(request: NextRequest) {
    return (
      !!config &&
      request.headers.get("host") === new URL(config.origin).host &&
      request.headers.get("origin") === config.origin &&
      request.headers.get("sec-fetch-site") !== "cross-site"
    );
  }
  function clear(response: NextResponse) {
    for (const name of Object.values(names))
      response.cookies.set(name, "", { ...options, maxAge: 0 });
    return response;
  }
  function saved(response: NextResponse, bundle: SessionBundle) {
    const seconds = Math.floor(now() / 1000);
    if (
      bundle.sessionToken.length > 3800 ||
      bundle.refreshToken.length > 3800 ||
      bundle.session.expiresAt <= seconds ||
      bundle.refreshExpiresAt <= seconds
    )
      throw new Error("Expired session");
    response.cookies.set(names.session, bundle.sessionToken, {
      ...options,
      maxAge: bundle.session.expiresAt - seconds,
    });
    response.cookies.set(names.refresh, bundle.refreshToken, {
      ...options,
      maxAge: Math.min(bundle.refreshExpiresAt - seconds, 30 * 86400),
    });
    return response;
  }
  return {
    async begin(request: NextRequest) {
      if (!config) return unavailable();
      if (!sameOrigin(request))
        return json(
          { error: "Open sign-in from this site and try again." },
          403,
        );
      const value = nonce();
      const response = json({ nonce: value });
      response.cookies.set(names.state, value, { ...options, maxAge: 600 });
      return response;
    },
    async complete(request: NextRequest) {
      if (!config) return unavailable();
      if (!sameOrigin(request))
        return json({ error: "Sign-in must finish on this site." }, 403);
      try {
        const input = completion.parse(await boundedJson(request));
        const state = request.cookies.get(names.state)?.value;
        if (!state || state !== input.nonce)
          return json({ error: "Start sign-in again from this page." }, 403);
        const bundle = await provider().verifyTokens(
          input.sessionToken,
          input.refreshToken,
        );
        const response = saved(json({ authenticated: true }), bundle);
        response.cookies.set(names.state, "", { ...options, maxAge: 0 });
        return response;
      } catch {
        return json(
          { error: "Both sign-in steps could not be verified. Start again." },
          401,
        );
      }
    },
    async session(request: NextRequest) {
      if (!config) return json({ configured: false, authenticated: false });
      const token = request.cookies.get(names.session)?.value;
      if (token && token.length <= 8192) {
        try {
          const session = await provider().validate(token);
          if (session.expiresAt > Math.floor(now() / 1000))
            return json({
              configured: true,
              authenticated: true,
              expiresAt: session.expiresAt,
            });
        } catch {
          /* Password-only, incomplete, invalid and expired sessions fail closed. */
        }
      }
      return json({
        configured: true,
        authenticated: false,
        canRefresh: !!request.cookies.get(names.refresh)?.value,
      });
    },
    async refresh(request: NextRequest) {
      if (!config) return unavailable();
      if (!sameOrigin(request))
        return json({ error: "Refresh must come from this site." }, 403);
      const token = request.cookies.get(names.refresh)?.value;
      if (!token || token.length > 8192)
        return clear(json({ authenticated: false }, 401));
      try {
        const bundle = await provider().refresh(token);
        return saved(
          json({ authenticated: true, expiresAt: bundle.session.expiresAt }),
          bundle,
        );
      } catch {
        return json(
          {
            authenticated: false,
            error: "Your session could not be renewed. Try again or sign in.",
          },
          401,
        );
      }
    },
    async logout(request: NextRequest) {
      if (!config) return unavailable();
      if (!sameOrigin(request))
        return json({ error: "Sign out must come from this site." }, 403);
      const token = request.cookies.get(names.refresh)?.value;
      let revoked = true;
      if (token && token.length <= 8192) {
        try {
          await provider().logout(token);
        } catch {
          revoked = false;
        }
      }
      return clear(json({ authenticated: false, revoked }));
    },
  };
}
