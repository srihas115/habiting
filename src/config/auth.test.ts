import { describe, expect, it } from "vitest";
import { readAuthConfiguration } from "./auth";

describe("authentication configuration", () => {
  const id = "PpublicProjectForSyntheticTests";
  const flow = { DESCOPE_FLOW_ID: "habiting-password-email" };
  it("keeps guest tracking available without auth setup", () => {
    expect(readAuthConfiguration({})).toBeNull();
  });
  it("requires a complete configuration without logging values", () => {
    expect(() =>
      readAuthConfiguration({ ...flow, DESCOPE_PROJECT_ID: id }),
    ).toThrow(/^Invalid authentication configuration: AUTH_ORIGIN$/);
    expect(() =>
      readAuthConfiguration({
        ...flow,
        DESCOPE_PROJECT_ID: "private-value",
        AUTH_ORIGIN: "https://user:private-value@app.example",
      }),
    ).toThrow(
      /^Invalid authentication configuration: DESCOPE_PROJECT_ID, AUTH_ORIGIN$/,
    );
  });
  it("allows exact HTTPS origins and local loopback HTTP only", () => {
    expect(
      readAuthConfiguration({
        ...flow,
        DESCOPE_PROJECT_ID: id,
        AUTH_ORIGIN: "https://app.example",
      }),
    ).toEqual({
      projectId: id,
      flowId: "habiting-password-email",
      origin: "https://app.example",
      secure: true,
    });
    expect(
      readAuthConfiguration({
        ...flow,
        DESCOPE_PROJECT_ID: id,
        AUTH_ORIGIN: "http://127.0.0.1:3000",
      })?.secure,
    ).toBe(false);
    for (const AUTH_ORIGIN of [
      "http://app.example",
      "https://app.example/path",
      "https://app.example?token=value",
      "https://app.example/#x",
      "ftp://app.example",
    ]) {
      expect(() =>
        readAuthConfiguration({ ...flow, DESCOPE_PROJECT_ID: id, AUTH_ORIGIN }),
      ).toThrow("AUTH_ORIGIN");
    }
    expect(() =>
      readAuthConfiguration({
        ...flow,
        DESCOPE_PROJECT_ID: id,
        AUTH_ORIGIN: "http://localhost:3000",
        APP_ENV: "staging",
      }),
    ).toThrow("AUTH_ORIGIN");
  });
});
