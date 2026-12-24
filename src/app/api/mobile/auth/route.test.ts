import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { verifyMobileToken } from "../../../../server/auth/mobile-token";

const mocks = vi.hoisted(() => ({
  currentSession: vi.fn(),
  getToken: vi.fn(),
}));

vi.mock("../../../../server/auth/session", () => ({
  currentSession: mocks.currentSession,
}));

vi.mock("next-auth/jwt", () => ({
  getToken: mocks.getToken,
}));

const { GET } = await import("./route");

const origin = "http://127.0.0.1:3000";
const secret = "synthetic-mobile-auth-secret-long-enough-000000";
const config = {
  origin,
  secret,
  googleClientId: "1234567890-syntheticclientid01.apps.googleusercontent.com",
  googleClientSecret: "synthetic-client-secret",
  secure: false,
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => vi.unstubAllEnvs());

describe("mobile auth bridge route", () => {
  it("returns 503 when auth is not configured", async () => {
    mocks.currentSession.mockResolvedValue({ config: null, session: null });
    const response = await GET(new NextRequest(`${origin}/api/mobile/auth`));
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("redirects unauthenticated requests to /login with callbackUrl", async () => {
    mocks.currentSession.mockResolvedValue({ config, session: null });
    const response = await GET(new NextRequest(`${origin}/api/mobile/auth`));
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      `${origin}/login?callbackUrl=%2Fapi%2Fmobile%2Fauth`,
    );
  });

  it("mints a mobile token and redirects to habiting://auth when signed in", async () => {
    mocks.currentSession.mockResolvedValue({
      config,
      session: {
        expires: "2027-01-01T00:00:00.000Z",
        user: { email: "synthetic@example.test" },
      },
    });
    mocks.getToken.mockResolvedValue({
      provider: "google",
      sub: "google|opaque-123",
      email: "synthetic@example.test",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const response = await GET(new NextRequest(`${origin}/api/mobile/auth`));
    expect(response.status).toBe(302);
    const location = response.headers.get("location");
    expect(location).toBeTruthy();
    const redirectUrl = new URL(location!);
    expect(redirectUrl.protocol).toBe("habiting:");
    expect(redirectUrl.hostname).toBe("auth");
    expect(redirectUrl.searchParams.get("email")).toBe(
      "synthetic@example.test",
    );
    const token = redirectUrl.searchParams.get("token");
    expect(token).toBeTruthy();
    expect(verifyMobileToken(token!, { secret })).toMatchObject({
      iss: "https://accounts.google.com",
      sub: "google|opaque-123",
      email: "synthetic@example.test",
    });
  });

  it("returns JSON when ?format=json is requested", async () => {
    mocks.currentSession.mockResolvedValue({
      config,
      session: {
        expires: "2027-01-01T00:00:00.000Z",
        user: { email: "synthetic@example.test" },
      },
    });
    mocks.getToken.mockResolvedValue({
      provider: "google",
      sub: "google|opaque-123",
      exp: Math.floor(Date.now() / 1000) + 3600,
    });

    const response = await GET(
      new NextRequest(`${origin}/api/mobile/auth?format=json`),
    );
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.email).toBe("synthetic@example.test");
    expect(verifyMobileToken(data.token, { secret })).toMatchObject({
      sub: "google|opaque-123",
    });
  });

  it("rejects non-habiting redirect_uri values to prevent open redirects", async () => {
    mocks.currentSession.mockResolvedValue({ config, session: null });
    for (const bad of [
      "https://evil.example/steal",
      "habiting://other/path",
      "habiting://auth/extra",
      "javascript:alert(1)",
    ]) {
      const response = await GET(
        new NextRequest(
          `${origin}/api/mobile/auth?redirect_uri=${encodeURIComponent(bad)}`,
        ),
      );
      expect(response.status).toBe(400);
    }
  });
});
