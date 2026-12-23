"use client";

import { IconAlertTriangle } from "@tabler/icons-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./confirm-dialog.module.css";

/**
 * A modal warning built on the native <dialog>: it traps focus, closes on
 * Escape or a backdrop click, and returns focus to the button that opened it.
 */
export function ConfirmDialog({
  open,
  title,
  destructive = false,
  wide = false,
  onClose,
  children,
  actions,
}: {
  open: boolean;
  title: string;
  destructive?: boolean;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const bodyId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={wide ? `${styles.dialog} ${styles.wide}` : styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {open && (
        <div className={styles.content}>
          {destructive && (
            <div className={styles.icon} aria-hidden="true">
              <IconAlertTriangle size={22} stroke={1.75} />
            </div>
          )}
          <h2 id={titleId}>{title}</h2>
          <div id={bodyId} className={styles.body}>
            {children}
          </div>
          <div className={styles.actions}>{actions}</div>
        </div>
      )}
    </dialog>
  );
}
