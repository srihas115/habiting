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
  const cloud = !!process.env.HABITING_DATABASE_URL;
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
              Open your habits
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
        <h2>Your habits stay with your account.</h2>
        <p>
          {cloud
            ? "Cloud history belongs to the Google account that saved it. Use the same Google account on your phone to open that history."
            : "Cloud sync is not connected yet. Habits are saved separately for each Google account in this browser. Keep a backup before switching devices or clearing browser storage."}{" "}
          Signing out locks habits on this browser. Older browser history is
          imported only after your confirmation.
        </p>
        <Link href="/habits">Open your habits</Link>
      </section>
    </AuthShell>
  );
}
