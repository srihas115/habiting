import "server-only";
import type { AuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import type { AuthConfiguration } from "@/config/auth";

// 400 days is the maximum cookie Max-Age honored by modern browsers; Auth.js
// refreshes the sliding session daily while active so users stay signed in.
export const SESSION_MAX_AGE = 400 * 86400;
export const SESSION_UPDATE_AGE = 86400;

type GoogleProfileClaims = { email_verified?: unknown };

/** Only a Google account with a verified email may sign in. */
export function allowSignIn(
  account: { provider: string } | null,
  profile: GoogleProfileClaims | undefined,
) {
  return account?.provider === "google" && profile?.email_verified === true;
}

/**
 * Auth.js owns the Google OAuth exchange (PKCE + state, ID-token validation)
 * and the encrypted HttpOnly session cookie; habiting never mints tokens.
 * Sessions are stateless JWE cookies: no database adapter exists yet, so the
 * stable Google subject (`sub`) is what a later cloud profile maps to.
 */
export function authOptions(config: AuthConfiguration): AuthOptions {
  return {
    secret: config.secret,
    useSecureCookies: config.secure,
    providers: [
      GoogleProvider({
        clientId: config.googleClientId,
        clientSecret: config.googleClientSecret,
        authorization: {
          params: { prompt: "select_account", scope: "openid email profile" },
        },
      }),
    ],
    session: {
      strategy: "jwt",
      maxAge: SESSION_MAX_AGE,
      updateAge: SESSION_UPDATE_AGE,
    },
    jwt: { maxAge: SESSION_MAX_AGE },
    pages: { signIn: "/login", error: "/login" },
    callbacks: {
      signIn: ({ account, profile }) =>
        allowSignIn(account, profile as GoogleProfileClaims | undefined),
      jwt({ token, account }) {
        if (account) token.provider = account.provider;
        return token;
      },
      session({ session, token }) {
        // Expose only what the account page displays.
        return {
          expires: session.expires,
          user: {
            name: token.name ?? null,
            email: token.email ?? null,
            image: token.picture ?? null,
          },
        };
      },
      redirect({ url, baseUrl }) {
        // Same-origin redirects only; anything else returns to the habits page.
        if (url.startsWith("/") && !url.startsWith("//"))
          return `${baseUrl}${url}`;
        try {
          if (new URL(url).origin === baseUrl) return url;
        } catch {
          /* Unparseable URLs fall through to the safe default. */
        }
        return `${baseUrl}/habits`;
      },
    },
  };
}
