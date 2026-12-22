import "server-only";
import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { readAuthConfiguration } from "../../config/auth";

export type CloudIdentity = { issuer: string; subject: string };
/** Auth.js verifies/decrypts the cookie; identity never comes from request JSON. */
export async function requestIdentity(
  request: NextRequest,
): Promise<CloudIdentity | null> {
  const config = readAuthConfiguration(process.env);
  if (!config) return null;
  const token = await getToken({
    req: request,
    secret: config.secret,
    secureCookie: config.secure,
  });
  if (
    token?.provider !== "google" ||
    typeof token.sub !== "string" ||
    !token.sub ||
    token.sub.length > 2048 ||
    typeof token.exp !== "number" ||
    token.exp <= Date.now() / 1000
  )
    return null;
  return { issuer: "https://accounts.google.com", subject: token.sub };
}

/** Stable local cache namespace only; never accepted as cloud authorization. */
export function identityCacheKey(identity: CloudIdentity) {
  return createHash("sha256")
    .update(JSON.stringify([identity.issuer, identity.subject]))
    .digest("hex");
}
