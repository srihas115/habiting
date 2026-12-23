"use client";

import { IconBrandGoogle } from "@tabler/icons-react";
import { signIn, signOut } from "next-auth/react";
import { useState, useSyncExternalStore } from "react";
import styles from "./auth.module.css";
import { lockTracker, completeSignOut } from "../cloud-tracker/store";

export function GoogleSignInButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={styles.primary}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signIn("google", { callbackUrl: "/habits" }).catch(() =>
          setBusy(false),
        );
      }}
    >
      <IconBrandGoogle aria-hidden="true" size={20} />
      {busy ? "Opening Google…" : "Continue with Google"}
    </button>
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
