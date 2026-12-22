"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./auth.module.css";

type Status = "checking" | "signed-in" | "signed-out" | "error" | "signing-out";

export function AccountSession({ origin }: { origin: string }) {
  const [status, setStatus] = useState<Status>("checking");
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let checking = false;
    async function check() {
      if (checking || !active || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const update = async () => {
          let response = await fetch("/api/auth/session", {
            cache: "no-store",
            credentials: "same-origin",
          });
          if (!response.ok) throw new Error();
          let data = await response.json();
          if (!data.authenticated && data.canRefresh) {
            response = await fetch("/api/auth/refresh", {
              method: "POST",
              credentials: "same-origin",
              cache: "no-store",
            });
            if (!response.ok) throw new Error();
            data = await response.json();
          }
          return data as { authenticated: boolean; expiresAt?: number };
        };
        const data = navigator.locks
          ? await navigator.locks.request("habiting-auth-session", update)
          : await update();
        if (!active) return;
        setStatus(data.authenticated ? "signed-in" : "signed-out");
        const delay = data.expiresAt
          ? Math.max(
              10_000,
              Math.min(300_000, data.expiresAt * 1000 - Date.now() + 500),
            )
          : 300_000;
        clearTimeout(timer);
        timer = setTimeout(() => void check(), delay);
      } catch {
        if (active) setStatus("error");
      } finally {
        checking = false;
      }
    }
    const visible = () => {
      if (document.visibilityState === "visible") void check();
    };
    void check();
    window.addEventListener("focus", visible);
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("focus", visible);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [retry]);

  async function logout() {
    setStatus("signing-out");
    const action = async () => {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!response.ok) throw new Error();
      return response.json() as Promise<{ revoked: boolean }>;
    };
    try {
      const result = navigator.locks
        ? await navigator.locks.request("habiting-auth-session", action)
        : await action();
      setMessage(
        result.revoked
          ? "You’re signed out of habiting on this browser."
          : "Signed out on this browser. The provider could not confirm session revocation; try signing in and signing out again when it is available.",
      );
      setStatus("signed-out");
    } catch {
      setStatus("error");
    }
  }
  return (
    <section className={styles.card}>
      {status === "checking" || status === "signing-out" ? (
        <p role="status">
          {status === "checking" ? "Checking your session…" : "Signing out…"}
        </p>
      ) : status === "signed-in" ? (
        <>
          <p className={styles.success}>You’re signed in.</p>
          <p>
            Your login is remembered in this browser until your session expires
            or you sign out. habiting renews it while you use this account page.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/habits">
              Open your local habits
            </Link>
            <button className={styles.button} onClick={() => void logout()}>
              Sign out
            </button>
          </div>
        </>
      ) : status === "error" ? (
        <>
          <p role="alert">
            Your session could not be checked or renewed. Try again, or sign in
            with your email and password.
          </p>
          <div className={styles.actions}>
            <button
              className={styles.button}
              onClick={() => {
                setStatus("checking");
                setRetry((value) => value + 1);
              }}
            >
              Try again
            </button>
            <a className={styles.button} href={`${origin}/login`}>
              Sign in
            </a>
          </div>
        </>
      ) : (
        <>
          <p role="status">
            {message || "You’re not signed in on this browser."}
          </p>
          <a className={styles.primary} href={`${origin}/login`}>
            Sign in with your email and password
          </a>
        </>
      )}
    </section>
  );
}
