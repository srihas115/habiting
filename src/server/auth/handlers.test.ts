import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { authHandlers, authCookieNames } from "./handlers";
import type { AuthProvider, SessionBundle } from "./provider";

const origin = "https://habiting.example";
const config = {
  projectId: "PsyntheticProjectIdentifier",
  flowId: "habiting-password-email",
  origin,
  secure: true,
};
const names = authCookieNames(true);
const clock = 1_800_000_000;
const state = "synthetic-unpredictable-state";
const bundle: SessionBundle = {
  sessionToken: "synthetic-session",
  refreshToken: "synthetic-refresh",
  session: { subject: "synthetic-opaque-subject", expiresAt: clock + 600 },
  refreshExpiresAt: clock + 86400 * 30,
};
function setup() {
  const provider: AuthProvider = {
    verifyTokens: vi.fn(async () => bundle),
    validate: vi.fn(async () => bundle.session),
    refresh: vi.fn(async () => bundle),
    logout: vi.fn(async () => {}),
  };
  return {
    provider,
    handlers: authHandlers({
      config,
      provider: () => provider,
      nonce: () => state,
      now: () => clock * 1000,
    }),
  };
}
function request(
  path: string,
  method = "GET",
  cookie = "",
  from = origin,
  body?: object | string,
) {
  return new NextRequest(`${origin}${path}`, {
    method,
    headers: {
      origin: from,
      host: new URL(origin).host,
      cookie,
      "content-type": "application/json",
    },
    body:
      body === undefined
        ? undefined
        : typeof body === "string"
          ? body
          : JSON.stringify(body),
  });
}
const completion = {
  nonce: state,
  sessionToken: bundle.sessionToken,
  refreshToken: bundle.refreshToken,
};

describe("managed password/email-code login and persistent cookies", () => {
  it("fails closed while unconfigured", async () => {
    const provider = vi.fn();
    const handlers = authHandlers({ config: null, provider });
    expect(
      (await handlers.begin(request("/api/auth/begin", "POST"))).status,
    ).toBe(503);
    expect(
      await (await handlers.session(request("/api/auth/session"))).json(),
    ).toEqual({ configured: false, authenticated: false });
    expect(provider).not.toHaveBeenCalled();
  });
  it("rejects cross-site or missing-origin state changes before using the provider", async () => {
    const { provider, handlers } = setup();
    for (const from of ["https://foreign.example", ""]) {
      expect(
        (await handlers.begin(request("/api/auth/begin", "POST", "", from)))
          .status,
      ).toBe(403);
      expect(
        (
          await handlers.complete(
            request(
              "/api/auth/complete",
              "POST",
              `${names.state}=${state}`,
              from,
              completion,
            ),
          )
        ).status,
      ).toBe(403);
      expect(
        (
          await handlers.refresh(
            request(
              "/api/auth/refresh",
              "POST",
              `${names.refresh}=synthetic`,
              from,
            ),
          )
        ).status,
      ).toBe(403);
      expect(
        (
          await handlers.logout(
            request(
              "/api/auth/logout",
              "POST",
              `${names.refresh}=synthetic`,
              from,
            ),
          )
        ).status,
      ).toBe(403);
    }
    expect(provider.verifyTokens).not.toHaveBeenCalled();
    expect(provider.refresh).not.toHaveBeenCalled();
    expect(provider.logout).not.toHaveBeenCalled();
  });
  it("binds completion to a short-lived host-only HttpOnly nonce", async () => {
    const { handlers } = setup();
    const response = await handlers.begin(request("/api/auth/begin", "POST"));
    expect(await response.json()).toEqual({ nonce: state });
    expect(response.cookies.get(names.state)).toMatchObject({
      value: state,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
  it("rejects unrequested, mismatched, malformed and oversized completions", async () => {
    const { provider, handlers } = setup();
    for (const [cookie, body] of [
      ["", completion],
      [`${names.state}=wrong-state`, completion],
      [`${names.state}=${state}`, { ...completion, authenticated: true }],
      [`${names.state}=${state}`, "x".repeat(21_000)],
    ] as const) {
      const response = await handlers.complete(
        request("/api/auth/complete", "POST", cookie, origin, body),
      );
      expect([401, 403]).toContain(response.status);
      expect(response.cookies.get(names.session)).toBeUndefined();
    }
    expect(provider.verifyTokens).not.toHaveBeenCalled();
  });
  it("sets persistent cookies only after both provider tokens pass full-flow validation", async () => {
    const { provider, handlers } = setup();
    const response = await handlers.complete(
      request(
        "/api/auth/complete",
        "POST",
        `${names.state}=${state}`,
        origin,
        completion,
      ),
    );
    expect(provider.verifyTokens).toHaveBeenCalledWith(
      bundle.sessionToken,
      bundle.refreshToken,
    );
    expect(await response.json()).toEqual({ authenticated: true });
    expect(response.cookies.get(names.session)).toMatchObject({
      value: bundle.sessionToken,
      maxAge: 600,
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
    expect(response.cookies.get(names.refresh)).toMatchObject({
      maxAge: 86400 * 30,
      httpOnly: true,
      secure: true,
    });
    expect(response.cookies.get(names.refresh)?.domain).toBeUndefined();
    expect(response.cookies.get(names.state)?.maxAge).toBe(0);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    vi.mocked(provider.verifyTokens).mockRejectedValue(
      new Error("sensitive-provider-token"),
    );
    const denied = await handlers.complete(
      request(
        "/api/auth/complete",
        "POST",
        `${names.state}=${state}`,
        origin,
        completion,
      ),
    );
    expect(denied.status).toBe(401);
    expect(denied.cookies.get(names.session)).toBeUndefined();
    expect(await denied.text()).not.toContain("sensitive-provider-token");
  });
  it("validates every session read without returning a token or subject", async () => {
    const { provider, handlers } = setup();
    const response = await handlers.session(
      request(
        "/api/auth/session",
        "GET",
        `${names.session}=${bundle.sessionToken}`,
      ),
    );
    expect(provider.validate).toHaveBeenCalledWith(bundle.sessionToken);
    expect(await response.json()).toEqual({
      configured: true,
      authenticated: true,
      expiresAt: clock + 600,
    });
    vi.mocked(provider.validate).mockRejectedValue(
      new Error("incomplete-or-expired"),
    );
    const invalid = await handlers.session(
      request(
        "/api/auth/session",
        "GET",
        `${names.session}=bad; ${names.refresh}=opaque`,
      ),
    );
    expect(await invalid.json()).toEqual({
      configured: true,
      authenticated: false,
      canRefresh: true,
    });
    expect(provider.refresh).not.toHaveBeenCalled();
  });
  it("renews after restart through the provider and stores rotated cookies", async () => {
    const { provider, handlers } = setup();
    const response = await handlers.refresh(
      request("/api/auth/refresh", "POST", `${names.refresh}=existing-refresh`),
    );
    expect(provider.refresh).toHaveBeenCalledWith("existing-refresh");
    expect(await response.json()).toEqual({
      authenticated: true,
      expiresAt: clock + 600,
    });
    expect(response.cookies.get(names.refresh)?.value).toBe(
      bundle.refreshToken,
    );
    vi.mocked(provider.refresh).mockRejectedValue(
      new Error("sensitive-provider-message"),
    );
    const failed = await handlers.refresh(
      request("/api/auth/refresh", "POST", `${names.refresh}=old`),
    );
    expect(failed.status).toBe(401);
    expect(failed.cookies.get(names.session)).toBeUndefined();
    expect(await failed.text()).not.toContain("sensitive-provider-message");
  });
  it("revokes on sign-out and clears auth cookies without touching tracker data", async () => {
    const { provider, handlers } = setup();
    const response = await handlers.logout(
      request("/api/auth/logout", "POST", `${names.refresh}=existing-refresh`),
    );
    expect(provider.logout).toHaveBeenCalledWith("existing-refresh");
    expect(await response.json()).toEqual({
      authenticated: false,
      revoked: true,
    });
    for (const name of Object.values(names))
      expect(response.cookies.get(name)?.maxAge).toBe(0);
    vi.mocked(provider.logout).mockRejectedValue(new Error("outage"));
    const outage = await handlers.logout(
      request("/api/auth/logout", "POST", `${names.refresh}=existing-refresh`),
    );
    expect(await outage.json()).toEqual({
      authenticated: false,
      revoked: false,
    });
    expect(outage.cookies.get(names.refresh)?.maxAge).toBe(0);
  });
});
