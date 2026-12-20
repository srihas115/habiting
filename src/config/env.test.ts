import { describe, expect, it } from "vitest";
import { readPublicEnvironment, readServerEnvironment } from "./env";
describe("environment boundary", () => {
  it("runs locally without backend credentials", () => {
    expect(readServerEnvironment({})).toEqual({
      APP_ENV: "local",
      APP_ORIGIN: "http://localhost:3000",
    });
    expect(readPublicEnvironment({}).NEXT_PUBLIC_APP_NAME).toBe("habiting");
  });
  it("requires a valid HTTPS origin for staging and production", () => {
    expect(() => readServerEnvironment({ APP_ENV: "staging" })).toThrow(
      "APP_ORIGIN",
    );
    expect(
      readServerEnvironment({
        APP_ENV: "production",
        APP_ORIGIN: "https://example.com",
      }).APP_ENV,
    ).toBe("production");
    for (const APP_ORIGIN of [
      "bad",
      "ftp://example.com",
      "https://example.com/path",
      "https://user:secret@example.com",
      "https://example.com?token=secret",
    ])
      expect(() => readServerEnvironment({ APP_ORIGIN })).toThrow("APP_ORIGIN");
  });
  it("rejects unsupported environments and empty branding", () => {
    expect(() => readServerEnvironment({ APP_ENV: "preview" })).toThrow(
      "APP_ENV",
    );
    expect(() => readPublicEnvironment({ NEXT_PUBLIC_APP_NAME: " " })).toThrow(
      "NEXT_PUBLIC_APP_NAME",
    );
  });
  it("uses the exact Vercel preview host when staging has no explicit origin", () => {
    const preview = {
      APP_ENV: "staging",
      VERCEL: "1",
      VERCEL_ENV: "preview",
      VERCEL_URL: "habiting-example-srihas115-projects.vercel.app",
    };
    expect(readServerEnvironment(preview)).toEqual({
      APP_ENV: "staging",
      APP_ORIGIN: "https://habiting-example-srihas115-projects.vercel.app",
    });
    expect(
      readServerEnvironment({
        ...preview,
        APP_ORIGIN: "https://staging.example.com",
      }).APP_ORIGIN,
    ).toBe("https://staging.example.com");
    expect(() =>
      readServerEnvironment({ ...preview, APP_ORIGIN: "http://localhost:3000" }),
    ).toThrow("APP_ORIGIN");
  });
  it("keeps production and non-Vercel staging origins explicit", () => {
    for (const overrides of [
      { APP_ENV: "production" },
      { VERCEL: undefined },
      { VERCEL_ENV: "production" },
    ]) {
      expect(() =>
        readServerEnvironment({
          APP_ENV: "staging",
          VERCEL: "1",
          VERCEL_ENV: "preview",
          VERCEL_URL: "habiting-example.vercel.app",
          ...overrides,
        }),
      ).toThrow("APP_ORIGIN");
    }
  });
  it("rejects malformed or unrelated preview hosts without exposing values", () => {
    for (const VERCEL_URL of [
      "",
      "https://habiting.vercel.app",
      "user:secret@habiting.vercel.app",
      "habiting.vercel.app/path",
      "habiting.vercel.app?token=secret",
      "habiting.vercel.app.evil.example",
      "other.example.com",
      "-invalid.vercel.app",
    ]) {
      expect(() =>
        readServerEnvironment({
          APP_ENV: "staging",
          VERCEL: "1",
          VERCEL_ENV: "preview",
          VERCEL_URL,
        }),
      ).toThrow(/^Invalid environment configuration: APP_ORIGIN$/);
    }
  });
  it("does not expose secrets or unknown environment fields", () => {
    const secret = "never-log-this-secret";
    expect(() => readServerEnvironment({ APP_ORIGIN: secret })).toThrow(
      /^Invalid environment configuration: APP_ORIGIN$/,
    );
    expect(
      readPublicEnvironment({
        NEXT_PUBLIC_APP_NAME: "My habits",
        ...{ PRIVATE_KEY: secret },
      }),
    ).toEqual({ NEXT_PUBLIC_APP_NAME: "My habits" });
  });
});
