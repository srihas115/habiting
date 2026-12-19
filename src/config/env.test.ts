import { describe, expect, it } from "vitest";
import { readPublicEnvironment, readServerEnvironment } from "./env";
describe("environment boundary", () => {
  it("runs locally without backend credentials", () => {
    expect(readServerEnvironment({})).toEqual({
      APP_ENV: "local",
      APP_ORIGIN: "http://localhost:3000",
    });
    expect(readPublicEnvironment({}).NEXT_PUBLIC_APP_NAME).toBe("Momentum");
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
