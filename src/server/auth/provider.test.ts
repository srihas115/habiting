import { beforeEach, describe, expect, it, vi } from "vitest";
const sdk = vi.hoisted(() => ({
  validateSession: vi.fn(),
  validateJwt: vi.fn(),
  refreshSession: vi.fn(),
  logout: vi.fn(),
}));
vi.mock("@descope/node-sdk", () => ({ default: vi.fn(() => sdk) }));
import { createProvider } from "./provider";

const projectId = "PsyntheticProjectIdentifier";
const subject = "opaque-user-subject";
const session = () => ({
  sub: subject,
  exp: Math.floor(Date.now() / 1000) + 600,
  iss: `https://api.descope.com/${projectId}`,
  drn: "DS",
  amr: ["pwd", "email"],
  habiting_auth_policy: "password-email-code-v1",
});

describe("managed password/email-code assurance", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sdk.validateSession.mockResolvedValue({ token: session() });
    sdk.validateJwt.mockResolvedValue({
      token: {
        ...session(),
        drn: "DSR",
        exp: Math.floor(Date.now() / 1000) + 86400,
      },
    });
  });
  it("requires SDK verification plus the correct issuer, token kind, expiry and subject", async () => {
    const provider = createProvider(projectId);
    await expect(
      provider.validate("opaque-provider-token"),
    ).resolves.toMatchObject({ subject });
    expect(sdk.validateSession).toHaveBeenCalledWith("opaque-provider-token", {
      audience: projectId,
    });
    for (const override of [
      { drn: "DSR" },
      { iss: "wrong-project" },
      { exp: 1 },
      { sub: "" },
    ]) {
      sdk.validateSession.mockResolvedValue({
        token: { ...session(), ...override },
      });
      await expect(provider.validate("opaque-provider-token")).rejects.toThrow(
        "Invalid provider session",
      );
    }
    sdk.validateSession.mockRejectedValue(new Error("invalid signature"));
    await expect(provider.validate("forged-token")).rejects.toThrow();
  });
  it("rejects password-only, OTP-only, Google, missing policy and client-set policy claims", async () => {
    const provider = createProvider(projectId);
    for (const override of [
      { amr: ["pwd"] },
      { amr: ["email"] },
      { amr: ["oauth"] },
      { habiting_auth_policy: undefined },
      {
        habiting_auth_policy: undefined,
        nsec: { habiting_auth_policy: "password-email-code-v1" },
      },
    ]) {
      sdk.validateSession.mockResolvedValue({
        token: { ...session(), ...override },
      });
      await expect(provider.validate("incomplete-session")).rejects.toThrow(
        "Invalid provider session",
      );
    }
  });
  it("verifies both tokens and rejects mixed subjects or incomplete refresh assurance", async () => {
    const provider = createProvider(projectId);
    await expect(
      provider.verifyTokens("session", "refresh"),
    ).resolves.toMatchObject({
      sessionToken: "session",
      refreshToken: "refresh",
      session: { subject },
    });
    sdk.validateJwt.mockResolvedValue({
      token: { ...session(), drn: "DSR", sub: "different-user" },
    });
    await expect(provider.verifyTokens("session", "refresh")).rejects.toThrow(
      "Invalid provider session",
    );
    sdk.validateJwt.mockResolvedValue({
      token: { ...session(), drn: "DSR", amr: ["pwd"] },
    });
    await expect(provider.verifyTokens("session", "refresh")).rejects.toThrow(
      "Invalid provider session",
    );
  });
  it("uses managed refresh rotation and provider logout without minting local sessions", async () => {
    sdk.refreshSession.mockResolvedValue({
      jwt: "new-session",
      refreshJwt: "new-refresh",
    });
    const provider = createProvider(projectId);
    await expect(provider.refresh("old-refresh")).resolves.toMatchObject({
      sessionToken: "new-session",
      refreshToken: "new-refresh",
    });
    expect(sdk.refreshSession).toHaveBeenCalledWith("old-refresh", {
      audience: projectId,
    });
    sdk.logout.mockResolvedValue({ ok: true });
    await provider.logout("new-refresh");
    expect(sdk.logout).toHaveBeenCalledWith("new-refresh");
    sdk.logout.mockResolvedValue({ ok: false });
    await expect(provider.logout("refresh")).rejects.toThrow(
      "Provider unavailable",
    );
  });
});
