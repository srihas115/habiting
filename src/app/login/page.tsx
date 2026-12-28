import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { GoogleSignInButton } from "@/features/auth/auth-buttons";
import { AuthShell } from "@/features/auth/auth-shell";
import styles from "@/features/auth/auth.module.css";
import { currentSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Sign in · habiting" };
export const dynamic = "force-dynamic";

// Fixed messages keyed by Auth.js error codes; query text never becomes HTML.
const errors: Record<string, string> = {
  AccessDenied:
    "That Google account could not be used. Use an account with a verified email address.",
  OAuthSignin: "Google sign-in could not start. Please try again.",
  OAuthCallback:
    "Sign-in was cancelled or did not finish. You can try again when you’re ready.",
  Callback: "That sign-in could not be completed. Start again from this page.",
  Configuration: "Google sign-in is temporarily unavailable. Please try again.",
  Default: "That sign-in could not be completed. Start again from this page.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; signedOut?: string }>;
}) {
  const { config, session } = await currentSession();
  if (config && (await headers()).get("host") !== new URL(config.origin).host)
    redirect(`${config.origin}/login`);
  if (session) redirect("/");
  const query = await searchParams;
  const error =
    typeof query.error === "string"
      ? (errors[query.error] ?? errors.Default)
      : undefined;
  return (
    <AuthShell>
      <div className={styles.loginLayout}>
        <div className={styles.loginIntro}>
          <h1>Sign in to habiting</h1>
          <p className={styles.muted}>
            Use your Google account to open your tracker.
          </p>
        </div>
        <div className={styles.loginActions}>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {query.signedOut && !error && (
            <p className={styles.status} role="status">
              You’re signed out of habiting on this browser.
            </p>
          )}
          {config ? (
            <>
              <GoogleSignInButton />
              <p className={styles.note}>
                Google handles your password and 2-step verification. habiting
                only receives your name, email address and profile picture.
              </p>
            </>
          ) : (
            <div className={styles.unavailable}>
              <h2>Google sign-in is being connected.</h2>
              <p className={styles.muted}>
                Habits remain locked until Google sign-in is configured.
              </p>
            </div>
          )}
          <div className={styles.loginFooter}>
            <p className={styles.note}>
              Signing out locks habits on this browser. Use the same Google
              account to reopen its history.
            </p>
            <Link className={styles.button} href="/">
              Return home
            </Link>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
