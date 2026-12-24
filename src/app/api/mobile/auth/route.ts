import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { currentSession } from "../../../../server/auth/session";
import {
  GOOGLE_ISSUER,
  MOBILE_TOKEN_TTL_SECONDS,
  signMobileToken,
} from "../../../../server/auth/mobile-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_REDIRECT_URI = "habiting://auth";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
  "X-Content-Type-Options": "nosniff",
};

function isAllowedRedirectUri(value: string): boolean {
  if (value === ALLOWED_REDIRECT_URI) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "habiting:" &&
      parsed.hostname === "auth" &&
      parsed.pathname === "" &&
      parsed.search === "" &&
      parsed.hash === ""
    );
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { config, session } = await currentSession();
  if (!config) {
    return Response.json(
      { error: "Google sign-in is not configured yet." },
      { status: 503, headers },
    );
  }

  const redirectUriParam = request.nextUrl.searchParams.get("redirect_uri");
  if (redirectUriParam !== null && !isAllowedRedirectUri(redirectUriParam)) {
    return Response.json(
      { error: "Invalid redirect_uri." },
      { status: 400, headers },
    );
  }
  const redirectBase = redirectUriParam ?? ALLOWED_REDIRECT_URI;

  const jwt = session
    ? await getToken({
        req: request,
        secret: config.secret,
        secureCookie: config.secure,
      })
    : null;

  if (
    !session ||
    jwt?.provider !== "google" ||
    typeof jwt.sub !== "string" ||
    !jwt.sub ||
    jwt.sub.length > 2048 ||
    typeof jwt.exp !== "number" ||
    jwt.exp <= Date.now() / 1000
  ) {
    const loginUrl = new URL("/login", config.origin);
    loginUrl.searchParams.set("callbackUrl", "/api/mobile/auth");
    return new Response(null, {
      status: 302,
      headers: { ...headers, Location: loginUrl.toString() },
    });
  }

  const email =
    typeof session.user?.email === "string"
      ? session.user.email
      : typeof jwt.email === "string"
        ? jwt.email
        : null;

  const token = signMobileToken(
    { iss: GOOGLE_ISSUER, sub: jwt.sub, email },
    { secret: config.secret },
  );

  if (request.nextUrl.searchParams.get("format") === "json") {
    return Response.json(
      { token, email, expiresIn: MOBILE_TOKEN_TTL_SECONDS },
      { headers },
    );
  }

  const target = new URL(redirectBase);
  target.searchParams.set("token", token);
  if (email) {
    target.searchParams.set("email", email);
  }
  return new Response(null, {
    status: 302,
    headers: { ...headers, Location: target.toString() },
  });
}
