import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/features/auth/auth-buttons";
import { AuthShell } from "@/features/auth/auth-shell";
import styles from "@/features/auth/auth.module.css";
import { currentSession } from "@/server/auth/session";

export const metadata: Metadata = { title: "Your account · habiting" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const { config, session } = await currentSession();
  if (config && (await headers()).get("host") !== new URL(config.origin).host)
    redirect(`${config.origin}/account`);
  return (
    <AuthShell>
      <div>
        <p className={styles.eyebrow}>Your account</p>
        <h1>A familiar place to return.</h1>
      </div>
      {!config ? (
        <section className={styles.card}>
          <h2>Account setup is in progress.</h2>
          <p>Google sign-in is not configured on this deployment yet.</p>
        </section>
      ) : session ? (
        <section className={styles.card}>
          <p className={styles.success}>You’re signed in.</p>
          <p>
            Signed in with Google
            {session.user?.email ? ` as ${session.user.email}` : ""}. Your login
            is remembered in this browser for up to 30 days or until you sign
            out.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/habits">
              Open your local habits
            </Link>
            <SignOutButton />
          </div>
        </section>
      ) : (
        <section className={styles.card}>
          <p role="status">You’re not signed in on this browser.</p>
          <Link className={styles.primary} href="/login">
            Sign in with Google
          </Link>
        </section>
      )}
      <section className={styles.card}>
        <h2>Your habits are still local.</h2>
        <p>
          Signing in remembers your login. Habit history remains in this
          browser, separate from your signed-in account. Other people using this
          same browser can access that local history; signing out does not erase
          it. Use a trusted device and keep a backup from Profile.
        </p>
        <Link href="/habits">Return to local tracking</Link>
      </section>
    </AuthShell>
  );
}
