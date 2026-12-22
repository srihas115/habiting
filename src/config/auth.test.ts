import { describe, expect, it } from "vitest";
import { readAuthConfiguration } from "./auth";

const valid = {
  NEXTAUTH_URL: "https://app.example",
  NEXTAUTH_SECRET: "synthetic-test-secret-that-is-long-enough-000",
  GOOGLE_CLIENT_ID: "1234567890-syntheticclientid01.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "synthetic-client-secret",
};

describe("authentication configuration", () => {
  it("keeps guest tracking available without auth setup", () => {
    expect(readAuthConfiguration({})).toBeNull();
  });

  it("parses a complete configuration", () => {
    expect(readAuthConfiguration(valid)).toEqual({
      origin: "https://app.example",
      secret: valid.NEXTAUTH_SECRET,
      googleClientId: valid.GOOGLE_CLIENT_ID,
      googleClientSecret: valid.GOOGLE_CLIENT_SECRET,
      secure: true,
    });
  });

  it("requires every value together and reports field names only", () => {
    expect(() =>
      readAuthConfiguration({ GOOGLE_CLIENT_ID: valid.GOOGLE_CLIENT_ID }),
    ).toThrow(
      /^Invalid authentication configuration: NEXTAUTH_URL, NEXTAUTH_SECRET, GOOGLE_CLIENT_SECRET$/,
    );
    try {
      readAuthConfiguration({
        ...valid,
        NEXTAUTH_SECRET: "short-private-value",
        GOOGLE_CLIENT_ID: "private-value",
      });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).toMatch(/NEXTAUTH_SECRET, GOOGLE_CLIENT_ID$/);
      expect(String(error)).not.toContain("private-value");
    }
  });

  it("allows exact HTTPS origins and local loopback HTTP only", () => {
    for (const origin of [
      "http://127.0.0.1:3000",
      "http://localhost:3000",
      "https://habiting-git-dev-srihas115-projects.vercel.app",
    ])
      expect(
        readAuthConfiguration({ ...valid, NEXTAUTH_URL: origin })?.origin,
      ).toBe(origin);
    for (const origin of [
      "http://app.example",
      "https://app.example/login",
      "https://app.example/?next=1",
      "https://user:pass@app.example",
      "javascript:alert(1)",
    ])
      expect(() =>
        readAuthConfiguration({ ...valid, NEXTAUTH_URL: origin }),
      ).toThrow(/NEXTAUTH_URL$/);
  });

  it("requires HTTPS outside local development", () => {
    expect(() =>
      readAuthConfiguration({
        ...valid,
        APP_ENV: "staging",
        NEXTAUTH_URL: "http://127.0.0.1:3000",
      }),
    ).toThrow(/NEXTAUTH_URL$/);
    expect(
      readAuthConfiguration({ ...valid, NEXTAUTH_URL: "http://localhost:3000" })
        ?.secure,
    ).toBe(false);
  });
});
