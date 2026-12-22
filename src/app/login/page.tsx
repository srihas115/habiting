import type { Metadata } from "next";
import Link from "next/link";
import { readAuthConfiguration } from "@/config/auth";
import { AuthShell } from "@/features/auth/auth-shell";
import styles from "@/features/auth/auth.module.css";
import { LoginPanel } from "@/features/auth/login-panel";
import { headers } from "next/headers";

export const metadata: Metadata = { title: "Sign in · habiting" };
const errors: Record<string, string> = {
  unavailable: "Email sign-in is temporarily unavailable. Please try again.",
  callback: "That sign-in could not be completed. Start again from this page.",
  cancelled:
    "Sign-in was cancelled or did not finish. You can try again when you’re ready.",
};
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const config = readAuthConfiguration(process.env);
  const query = await searchParams;
  const canonical =
    !config || (await headers()).get("host") === new URL(config.origin).host;
  const error =
    typeof query.error === "string" ? errors[query.error] : undefined;
  return (
    <AuthShell>
      <div>
        <p className={styles.eyebrow}>Welcome back</p>
        <h1>A little progress, together.</h1>
        <p className={styles.muted}>
          Sign in with your email and password, then enter the code sent to your
          email.
        </p>
      </div>
      <section className={styles.card}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {config ? (
          <>
            {canonical ? (
              <LoginPanel projectId={config.projectId} flowId={config.flowId} />
            ) : (
              <a className={styles.primary} href={`${config.origin}/login`}>
                Open secure sign-in
              </a>
            )}
            <p className={styles.muted}>
              Every fresh sign-in needs your password and a code sent to your
              email. Background session renewal does not ask for another code.
            </p>
            <Link href="/account">Already signed in? Check your account</Link>
          </>
        ) : (
          <>
            <h2>Email sign-in is being connected.</h2>
            <p>
              Your local tracker is ready to use while the account connection is
              configured.
            </p>
          </>
        )}
      </section>
      <p className={styles.muted}>
        Signing in does not upload or move your saved habits yet. They stay in
        this browser at this site address. Save a backup before switching
        devices or URLs.
      </p>
      <Link href="/habits">Continue to your local habits</Link>
    </AuthShell>
  );
}
