import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { allowSignIn, authOptions } = await import("./options");

const config = {
  origin: "https://app.example",
  secret: "synthetic-test-secret-that-is-long-enough-000",
  googleClientId: "1234567890-syntheticclientid01.apps.googleusercontent.com",
  googleClientSecret: "synthetic-client-secret",
  secure: true,
};

describe("Google sign-in policy", () => {
  it("accepts only Google accounts with a verified email", () => {
    expect(allowSignIn({ provider: "google" }, { email_verified: true })).toBe(
      true,
    );
    expect(allowSignIn({ provider: "google" }, { email_verified: false })).toBe(
      false,
    );
    expect(
      allowSignIn({ provider: "google" }, { email_verified: "true" }),
    ).toBe(false);
    expect(allowSignIn({ provider: "google" }, undefined)).toBe(false);
    expect(allowSignIn({ provider: "github" }, { email_verified: true })).toBe(
      false,
    );
    expect(allowSignIn(null, { email_verified: true })).toBe(false);
  });

  it("configures one Google provider with secure, stateless sessions", () => {
    const options = authOptions(config);
    expect(options.providers.map((provider) => provider.id)).toEqual([
      "google",
    ]);
    expect(options.useSecureCookies).toBe(true);
    expect(options.session).toMatchObject({
      strategy: "jwt",
      maxAge: 400 * 86400,
      updateAge: 86400,
    });
    expect(options.jwt).toMatchObject({ maxAge: 400 * 86400 });
    expect(options.pages).toEqual({ signIn: "/login", error: "/login" });
  });

  it("redirects only within the configured origin", async () => {
    const redirect = authOptions(config).callbacks!.redirect!;
    const baseUrl = config.origin;
    expect(await redirect({ url: "/account", baseUrl })).toBe(
      "https://app.example/account",
    );
    expect(await redirect({ url: "https://app.example/habits", baseUrl })).toBe(
      "https://app.example/habits",
    );
    for (const url of [
      "https://evil.example/account",
      "//evil.example/account",
      "javascript:alert(1)",
    ])
      expect(await redirect({ url, baseUrl })).toBe(
        "https://app.example/habits",
      );
  });

  it("exposes only display fields in the session", async () => {
    const session = authOptions(config).callbacks!.session!;
    const result = await session({
      session: { expires: "2027-01-01T00:00:00.000Z", user: {} },
      token: {
        sub: "google-subject",
        name: "Synthetic User",
        email: "synthetic@example.test",
        picture: null,
        provider: "google",
      },
    } as never);
    expect(result).toEqual({
      expires: "2027-01-01T00:00:00.000Z",
      user: {
        name: "Synthetic User",
        email: "synthetic@example.test",
        image: null,
      },
    });
  });
});
