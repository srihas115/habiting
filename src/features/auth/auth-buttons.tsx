"use client";

import { IconBrandGoogle } from "@tabler/icons-react";
import { signIn, signOut } from "next-auth/react";
import { useState } from "react";
import styles from "./auth.module.css";

export function GoogleSignInButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={styles.primary}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signIn("google", { callbackUrl: "/account" }).catch(() =>
          setBusy(false),
        );
      }}
    >
      <IconBrandGoogle aria-hidden="true" size={20} />
      {busy ? "Opening Google…" : "Continue with Google"}
    </button>
  );
}

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={styles.button}
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void signOut({ callbackUrl: "/login?signedOut=1" }).catch(() =>
          setBusy(false),
        );
      }}
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
