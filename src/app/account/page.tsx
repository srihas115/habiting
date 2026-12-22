import type { Metadata } from "next";
import Link from "next/link";
import { readAuthConfiguration } from "@/config/auth";
import { AccountSession } from "@/features/auth/account-session";
import { AuthShell } from "@/features/auth/auth-shell";
import styles from "@/features/auth/auth.module.css";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Your account · habiting" };
export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const config = readAuthConfiguration(process.env);
  if (config && (await headers()).get("host") !== new URL(config.origin).host)
    redirect(`${config.origin}/account`);
  return (
    <AuthShell>
      <div>
        <p className={styles.eyebrow}>Your account</p>
        <h1>A familiar place to return.</h1>
      </div>
      {config ? (
        <AccountSession origin={config.origin} />
      ) : (
        <section className={styles.card}>
          <h2>Account setup is in progress.</h2>
          <p>Email sign-in is not configured on this deployment yet.</p>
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
