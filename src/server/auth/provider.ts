import "server-only";
import createSdk from "@descope/node-sdk";

export type VerifiedSession = { subject: string; expiresAt: number };
export type SessionBundle = {
  sessionToken: string;
  refreshToken: string;
  session: VerifiedSession;
  refreshExpiresAt: number;
};
export interface AuthProvider {
  verifyTokens(
    sessionToken: string,
    refreshToken: string,
  ): Promise<SessionBundle>;
  validate(token: string): Promise<VerifiedSession>;
  refresh(token: string): Promise<SessionBundle>;
  logout(token: string): Promise<void>;
}

export function createProvider(projectId: string): AuthProvider {
  // No management key is used. Descope owns the managed flow, signed tokens,
  // validation, refresh and revocation; the app never mints a session.
  const sdk = createSdk({
    projectId,
    managementKey: "",
    baseUrl: "https://api.descope.com",
  });
  function claims(token: Record<string, unknown>, kind: "DS" | "DSR") {
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof token.sub !== "string" ||
      !token.sub ||
      typeof token.exp !== "number" ||
      !Number.isSafeInteger(token.exp) ||
      token.exp <= now ||
      token.drn !== kind ||
      !Array.isArray(token.amr) ||
      !token.amr.includes("pwd") ||
      !token.amr.includes("email") ||
      token.habiting_auth_policy !== "password-email-code-v1" ||
      ![projectId, `https://api.descope.com/${projectId}`].includes(
        String(token.iss),
      )
    )
      throw new Error("Invalid provider session");
    return { subject: token.sub, expiresAt: token.exp };
  }
  async function validate(token: string) {
    const verified = await sdk.validateSession(token, { audience: projectId });
    return claims(verified.token, "DS");
  }
  async function bundle(
    sessionToken: string,
    refreshToken: string,
  ): Promise<SessionBundle> {
    const session = await validate(sessionToken);
    const refresh = claims(
      (await sdk.validateJwt(refreshToken, { audience: projectId })).token,
      "DSR",
    );
    if (session.subject !== refresh.subject)
      throw new Error("Invalid provider session");
    return {
      sessionToken,
      refreshToken,
      session,
      refreshExpiresAt: refresh.expiresAt,
    };
  }
  return {
    verifyTokens: bundle,
    validate,
    async refresh(token) {
      const result = await sdk.refreshSession(token, { audience: projectId });
      return bundle(result.jwt, result.refreshJwt ?? token);
    },
    async logout(token) {
      const response = await sdk.logout(token);
      if (!response.ok) throw new Error("Provider unavailable");
    },
  };
}
