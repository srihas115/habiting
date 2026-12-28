"use client";

import { IconEyeOff } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./privacy-blur.module.css";

/**
 * Optional privacy shield that blurs the entire viewport whenever the user
 * switches away from the browser tab or window.
 * Sets `data-privacy-blurred="true"` on `<html>` so real Gaussian `filter: blur()`
 * applies across the entire app even when `backdrop-filter` is unavailable or
 * skipped by the compositor.
 */
export function PrivacyBlurOverlay({ enabled }: { enabled: boolean }) {
  const [away, setAway] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    function syncVisibility() {
      setAway(document.hidden || !document.hasFocus());
    }
    function handleBlur() {
      setAway(true);
    }
    function handleFocus() {
      if (!document.hidden) setAway(false);
    }
    syncVisibility();
    window.addEventListener("blur", handleBlur);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !away) {
      delete document.documentElement.dataset.privacyBlurred;
      return;
    }
    document.documentElement.dataset.privacyBlurred = "true";
    return () => {
      delete document.documentElement.dataset.privacyBlurred;
    };
  }, [enabled, away]);

  if (!enabled || !away || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={styles.overlay}
      role="presentation"
      data-testid="privacy-blur-overlay"
      data-privacy-blur-overlay="true"
    >
      <div className={styles.card}>
        <div className={styles.icon} aria-hidden="true">
          <IconEyeOff size={28} stroke={1.75} />
        </div>
        <p className={styles.title}>Tab back in to see your habiting</p>
        <p className={styles.hint}>
          Privacy blur is on. Change this anytime in Settings → Privacy &amp;
          Security.
        </p>
      </div>
    </div>,
    document.body,
  );
}
