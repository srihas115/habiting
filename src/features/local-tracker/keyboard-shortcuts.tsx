"use client";

import { IconKeyboard } from "@tabler/icons-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import styles from "./tracker.module.css";

const noopSubscribe = () => () => {};
function detectMac() {
  if (typeof navigator === "undefined") return false;
  const ua =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent;
  return /mac|iphone|ipad|ipod/i.test(ua);
}

/** Hydration-safe platform detection for displaying ⌘ vs Ctrl keycaps. */
export function useIsMac() {
  return useSyncExternalStore(noopSubscribe, detectMac, () => false);
}

export function Keycap({ children }: { children: string }) {
  return <kbd className={styles.kbd}>{children}</kbd>;
}

export function ShortcutCombo({ keys }: { keys: string[] }) {
  return (
    <span className={styles.shortcutHint} aria-hidden="true">
      {keys.map((key) => (
        <Keycap key={key}>{key}</Keycap>
      ))}
    </span>
  );
}

const shortcuts: { label: string; keys: string[][] }[] = [
  { label: "Focus search in current tab", keys: [["/"]] },
  {
    label: "Search all habits, quits, and settings",
    keys: [
      ["⌘", "K"],
      ["Ctrl", "K"],
    ],
  },
  {
    label: "Show keyboard shortcuts",
    keys: [
      ["Ctrl", "/"],
      ["⌘", "/"],
    ],
  },
  {
    label: "Switch between main tabs",
    keys: [["←"], ["→"], ["Home"], ["End"]],
  },
  { label: "Move through search results and menus", keys: [["↑"], ["↓"]] },
  { label: "Open highlighted search result", keys: [["Enter"]] },
  { label: "Close dialog or menu", keys: [["Esc"]] },
];

export function KeyboardShortcutsList() {
  return (
    <dl className={styles.shortcutList}>
      {shortcuts.map(({ label, keys }) => (
        <div key={label} className={styles.shortcutRow}>
          <dt>{label}</dt>
          <dd className={styles.shortcutKeys}>
            {keys.map((combo, index) => (
              <span key={combo.join("+")} className={styles.shortcutGroup}>
                {index > 0 && <span className={styles.shortcutOr}>or</span>}
                <span className={styles.shortcutHint}>
                  {combo.map((key) => (
                    <Keycap key={key}>{key}</Keycap>
                  ))}
                </span>
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function KeyboardShortcuts() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const isMac = useIsMac();

  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (
        !(event.ctrlKey || event.metaKey) ||
        event.shiftKey ||
        event.key !== "/"
      )
        return;
      const activeDialog = document.querySelector("dialog[open]");
      if (activeDialog && !rootRef.current?.contains(activeDialog)) return;
      event.preventDefault();
      setOpen((prev) => !prev);
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);

  return (
    <div ref={rootRef}>
      <button
        type="button"
        className={`${styles.button} ${styles.searchTrigger}`}
        aria-keyshortcuts="Control+/ Meta+/"
        title="Keyboard shortcuts (Ctrl+/ or ⌘/)"
        onClick={() => setOpen(true)}
      >
        <span className={styles.searchTriggerLabel}>
          <IconKeyboard size={16} stroke={1.75} aria-hidden="true" />
          <span>Shortcuts</span>
        </span>
        <ShortcutCombo keys={[isMac ? "⌘" : "Ctrl", "/"]} />
      </button>
      <ConfirmDialog
        open={open}
        title="Keyboard shortcuts"
        onClose={() => setOpen(false)}
        actions={
          <button
            type="button"
            className={styles.button}
            onClick={() => setOpen(false)}
          >
            Close
          </button>
        }
      >
        <KeyboardShortcutsList />
      </ConfirmDialog>
    </div>
  );
}
