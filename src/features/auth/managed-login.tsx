"use client";

import { AuthProvider, Descope } from "@descope/react-sdk";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import styles from "./auth.module.css";

export default function ManagedLogin({
  projectId,
  flowId,
}: {
  projectId: string;
  flowId: string;
}) {
  const [nonce, setNonce] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { resolvedTheme } = useTheme();
  const router = useRouter();
  useEffect(() => {
    let active = true;
    fetch("/api/auth/begin", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const data = (await response.json()) as { nonce: string };
        if (active) setNonce(data.nonce);
      })
      .catch(() => {
        if (active)
          setError("Sign-in could not start. Reload this page and try again.");
      });
    return () => {
      active = false;
    };
  }, []);
  if (error)
    return (
      <div>
        <p role="alert" className={styles.error}>
          {error}
        </p>
        <button
          className={styles.button}
          onClick={() => window.location.reload()}
        >
          Start again
        </button>
      </div>
    );
  if (!nonce || saving)
    return (
      <p role="status">
        {saving ? "Verifying both sign-in steps…" : "Opening secure sign-in…"}
      </p>
    );
  return (
    <AuthProvider
      projectId={projectId}
      persistTokens={false}
      autoRefresh={false}
      storeLastAuthenticatedUser={false}
    >
      <Descope
        flowId={flowId}
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        onError={() =>
          setError(
            "Sign-in could not be completed. Start again when you’re ready.",
          )
        }
        onSuccess={async (event) => {
          setSaving(true);
          try {
            const response = await fetch("/api/auth/complete", {
              method: "POST",
              credentials: "same-origin",
              cache: "no-store",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                nonce,
                sessionToken: event.detail.sessionJwt,
                refreshToken: event.detail.refreshJwt,
              }),
            });
            if (!response.ok) throw new Error();
            router.replace("/account");
            router.refresh();
          } catch {
            setSaving(false);
            setError(
              "Both sign-in steps could not be verified. Start again; your local habits have not changed.",
            );
          }
        }}
      />
    </AuthProvider>
  );
}
