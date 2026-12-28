"use client";

import { IconBrandGoogle } from "@tabler/icons-react";
import { signIn, signOut } from "next-auth/react";
import { useState, useSyncExternalStore } from "react";
import styles from "./auth.module.css";
import { lockTracker, completeSignOut } from "../cloud-tracker/store";

const LAST_AUTH_KEY = "habiting.last-auth";
const noopSubscribe = () => () => {};
function readLastAuth() {
  try {
    return localStorage.getItem(LAST_AUTH_KEY) === "google";
  } catch {
    return false;
  }
}

export function GoogleSignInButton() {
  const [busy, setBusy] = useState(false);
  const lastUsed = useSyncExternalStore(
    noopSubscribe,
    readLastAuth,
    () => false,
  );
  return (
    <div className={styles.signInWrap}>
      <button
        className={styles.primary}
        disabled={busy}
        onClick={() => {
          setBusy(true);
          try {
            localStorage.setItem(LAST_AUTH_KEY, "google");
          } catch {
            // Ignore storage errors in restricted contexts.
          }
          void signIn("google", { callbackUrl: "/" }).catch(() =>
            setBusy(false),
          );
        }}
      >
        <IconBrandGoogle aria-hidden="true" size={20} />
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {lastUsed && <span className={styles.lastUsed}>Last used</span>}
    </div>
  );
}

let signOutState: "idle" | "busy" | "error" = "idle";
const signOutListeners = new Set<() => void>();
function setSignOutState(state: typeof signOutState) {
  signOutState = state;
  for (const listener of signOutListeners) listener();
}
function subscribeSignOut(listener: () => void) {
  signOutListeners.add(listener);
  return () => {
    signOutListeners.delete(listener);
  };
}
export function SignOutButton() {
  const state = useSyncExternalStore(
    subscribeSignOut,
    () => signOutState,
    () => "idle",
  );
  const busy = state === "busy";
  const error = state === "error";
  return (
    <>
      <button
        className={styles.button}
        disabled={busy}
        onClick={async () => {
          setSignOutState("busy");
          lockTracker();
          try {
            await signOut({
              redirect: false,
              callbackUrl: "/login?signedOut=1",
            });
            const check = await fetch("/api/auth/session", {
              cache: "no-store",
              credentials: "same-origin",
            });
            if (!check.ok || (await check.json()).user)
              throw new Error("Sign-out is not confirmed");
            completeSignOut();
            window.location.replace("/login?signedOut=1");
          } catch {
            setSignOutState("error");
          }
        }}
      >
        {busy ? "Signing out…" : "Sign out"}
      </button>
      {error && <span role="alert">Sign-out could not finish. Try again.</span>}
    </>
  );
}
