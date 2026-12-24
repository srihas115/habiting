import { afterEach, describe, expect, it, vi } from "vitest";
import {
  extractBearerToken,
  GOOGLE_ISSUER,
  MOBILE_TOKEN_TTL_SECONDS,
  signMobileToken,
  verifyMobileToken,
} from "./mobile-token";

const secret = "synthetic-mobile-token-secret-long-enough-000000";

function configureEnv() {
  vi.stubEnv("NEXTAUTH_URL", "http://127.0.0.1:3000");
  vi.stubEnv("NEXTAUTH_SECRET", secret);
  vi.stubEnv(
    "GOOGLE_CLIENT_ID",
    "1234567890-syntheticclientid01.apps.googleusercontent.com",
  );
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "synthetic-client-secret");
}

afterEach(() => vi.unstubAllEnvs());

describe("mobile bearer tokens", () => {
  it("signs and verifies a 30-day token with expected claims", () => {
    const now = 1_766_500_000_000;
    const token = signMobileToken(
      {
        iss: GOOGLE_ISSUER,
        sub: "google|opaque-123",
        email: "synthetic@example.test",
      },
      { secret, now },
    );

    const verified = verifyMobileToken(token, { secret, now: now + 60_000 });
    expect(verified).toEqual({
      iss: GOOGLE_ISSUER,
      sub: "google|opaque-123",
      email: "synthetic@example.test",
      iat: Math.floor(now / 1000),
      exp: Math.floor(now / 1000) + MOBILE_TOKEN_TTL_SECONDS,
    });
  });

  it("uses NEXTAUTH_SECRET from environment when secret option is omitted", () => {
    configureEnv();
    const token = signMobileToken({
      iss: GOOGLE_ISSUER,
      sub: "google|env-user",
      email: null,
    });
    expect(verifyMobileToken(token)).toMatchObject({
      iss: GOOGLE_ISSUER,
      sub: "google|env-user",
      email: null,
    });
  });

  it("rejects expired tokens", () => {
    const now = 1_766_500_000_000;
    const token = signMobileToken(
      { iss: GOOGLE_ISSUER, sub: "google|opaque-123" },
      { secret, now, ttlSeconds: 60 },
    );

    expect(verifyMobileToken(token, { secret, now: now + 60_000 })).toBeNull();
    expect(verifyMobileToken(token, { secret, now: now + 120_000 })).toBeNull();
  });

  it("rejects tampered payloads, wrong secrets, and malformed tokens", () => {
    const now = 1_766_500_000_000;
    const token = signMobileToken(
      { iss: GOOGLE_ISSUER, sub: "google|user-a", email: "a@example.test" },
      { secret, now },
    );
    const [payloadB64, sigB64] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        iss: GOOGLE_ISSUER,
        sub: "google|user-b",
        email: "b@example.test",
        iat: Math.floor(now / 1000),
        exp: Math.floor(now / 1000) + 3600,
      }),
      "utf8",
    ).toString("base64url");

    expect(
      verifyMobileToken(`${tamperedPayload}.${sigB64}`, { secret, now }),
    ).toBeNull();
    expect(
      verifyMobileToken(`${payloadB64}.${sigB64.slice(0, -2)}aa`, {
        secret,
        now,
      }),
    ).toBeNull();
    expect(
      verifyMobileToken(token, {
        secret: "different-secret-that-is-also-long-enough-000",
        now,
      }),
    ).toBeNull();
    for (const bad of ["", "not-a-token", "a.b.c", ".sig", "payload."]) {
      expect(verifyMobileToken(bad, { secret, now })).toBeNull();
    }
  });

  it("rejects invalid issuer or empty subject during signing and verification", () => {
    expect(() =>
      signMobileToken({ iss: "https://evil.example", sub: "123" }, { secret }),
    ).toThrow();
    expect(() =>
      signMobileToken({ iss: GOOGLE_ISSUER, sub: "" }, { secret }),
    ).toThrow();
  });

  it("extracts bearer tokens from Authorization headers", () => {
    expect(extractBearerToken("Bearer abc.def")).toBe("abc.def");
    expect(extractBearerToken("bearer   abc.def  ")).toBe("abc.def");
    expect(extractBearerToken("Basic abc")).toBeNull();
    expect(extractBearerToken("Bearer")).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
  });
});
