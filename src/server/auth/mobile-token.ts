import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { readAuthConfiguration } from "../../config/auth";

export const GOOGLE_ISSUER = "https://accounts.google.com";
export const MOBILE_TOKEN_TTL_SECONDS = 30 * 86400;

export type MobileTokenPayload = {
  iss: string;
  sub: string;
  email: string | null;
  iat: number;
  exp: number;
};

export type MobileTokenIdentity = {
  iss: string;
  sub: string;
  email?: string | null;
};

type TokenOptions = {
  secret?: string;
  now?: number;
  ttlSeconds?: number;
};

function resolveSecret(explicit?: string): string | null {
  if (typeof explicit === "string") {
    return explicit.length >= 32 ? explicit : null;
  }
  try {
    return readAuthConfiguration(process.env)?.secret ?? null;
  } catch {
    return null;
  }
}

function signSegment(payloadB64: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payloadB64).digest();
}

export function signMobileToken(
  identity: MobileTokenIdentity,
  options?: TokenOptions,
): string {
  const secret = resolveSecret(options?.secret);
  if (!secret) {
    throw new Error("Authentication secret is not configured.");
  }
  if (
    identity.iss !== GOOGLE_ISSUER ||
    typeof identity.sub !== "string" ||
    !identity.sub ||
    identity.sub.length > 2048
  ) {
    throw new Error("Invalid mobile token identity.");
  }

  const nowSeconds = Math.floor((options?.now ?? Date.now()) / 1000);
  const ttl = options?.ttlSeconds ?? MOBILE_TOKEN_TTL_SECONDS;
  const payload: MobileTokenPayload = {
    iss: identity.iss,
    sub: identity.sub,
    email: typeof identity.email === "string" ? identity.email : null,
    iat: nowSeconds,
    exp: nowSeconds + ttl,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sigB64 = signSegment(payloadB64, secret).toString("base64url");
  return `${payloadB64}.${sigB64}`;
}

export function verifyMobileToken(
  token: string,
  options?: TokenOptions,
): MobileTokenPayload | null {
  const secret = resolveSecret(options?.secret);
  if (!secret || typeof token !== "string" || !token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigB64, "base64url");
  } catch {
    return null;
  }
  const expectedSig = signSegment(payloadB64, secret);
  if (
    actualSig.length !== expectedSig.length ||
    !timingSafeEqual(actualSig, expectedSig)
  ) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const nowSeconds = Math.floor((options?.now ?? Date.now()) / 1000);

  if (
    record.iss !== GOOGLE_ISSUER ||
    typeof record.sub !== "string" ||
    !record.sub ||
    record.sub.length > 2048 ||
    (record.email !== null &&
      record.email !== undefined &&
      typeof record.email !== "string") ||
    typeof record.iat !== "number" ||
    !Number.isFinite(record.iat) ||
    typeof record.exp !== "number" ||
    !Number.isFinite(record.exp) ||
    record.exp <= nowSeconds ||
    record.iat > record.exp
  ) {
    return null;
  }

  return {
    iss: record.iss,
    sub: record.sub,
    email: typeof record.email === "string" ? record.email : null,
    iat: record.iat,
    exp: record.exp,
  };
}

export function extractBearerToken(
  authorizationHeader: string | null,
): string | null {
  if (!authorizationHeader) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(authorizationHeader.trim());
  return match ? match[1] : null;
}
