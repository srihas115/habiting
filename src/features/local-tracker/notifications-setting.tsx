"use client";

import { IconBell } from "@tabler/icons-react";
import { useState, useSyncExternalStore } from "react";
import type { TrackerData } from "./model";
import { collectReminders, formatReminderTime } from "./reminders";
import styles from "./tracker.module.css";

const noopSubscribe = () => () => {};

function readNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export function NotificationsSetting({
  data,
  today,
  enabled,
  pending,
  showHeading = true,
  onToggle,
}: {
  data: TrackerData;
  today: string;
  enabled: boolean;
  pending: boolean;
  showHeading?: boolean;
  onToggle: (next: boolean) => Promise<boolean>;
}) {
  const initialPermission = useSyncExternalStore(
    noopSubscribe,
    readNotificationPermission,
    () => "default" as const,
  );
  const [overridePermission, setOverridePermission] = useState<
    NotificationPermission | "unsupported" | null
  >(null);
  const [status, setStatus] = useState("");
  const permission = overridePermission ?? initialPermission;
  const reminders = collectReminders(data, today);

  async function requestPermission(): Promise<boolean> {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setOverridePermission("unsupported");
      return false;
    }
    const result = await Notification.requestPermission();
    setOverridePermission(result);
    if (result === "granted") {
      setStatus("Browser notifications allowed.");
      return true;
    }
    if (result === "denied") {
      setStatus(
        "Notifications are blocked in your browser settings. Allow them for this site to receive reminders.",
      );
      return false;
    }
    setStatus("Notification permission was not granted.");
    return false;
  }

  async function handleToggle(next: boolean) {
    setStatus("");
    if (next && permission !== "granted") {
      const granted = await requestPermission();
      if (!granted) return;
    }
    await onToggle(next);
  }

  function sendTest() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") {
      setStatus("Enable browser notifications first to send a test.");
      return;
    }
    new Notification("habiting reminder test", {
      body: "Reminders are ready for your scheduled habits and check-ins.",
    });
    setStatus("Sent a test notification.");
  }

  const permissionLabel =
    permission === "granted"
      ? "Allowed in this browser"
      : permission === "denied"
        ? "Blocked in browser settings"
        : permission === "unsupported"
          ? "Not supported in this browser"
          : "Not enabled yet";

  return (
    <section
      className={styles.panel}
      aria-labelledby={showHeading ? "notifications-title" : undefined}
      aria-label={showHeading ? undefined : "Notifications"}
    >
      {showHeading && <h2 id="notifications-title">Notifications</h2>}
      <p className={styles.hint}>
        Set optional reminder times on any habit or individual checklist item
        (like Morning or Evening). Web reminders fire locally while habiting is
        open in your browser. For background reminders when closed, enable
        notifications in the iOS or Android app.
      </p>
      <div className={styles.choiceList}>
        <label>
          <input
            type="checkbox"
            checked={enabled}
            disabled={pending || permission === "unsupported"}
            onChange={(event) => void handleToggle(event.target.checked)}
          />
          <span>Enable habit reminder notifications</span>
        </label>
      </div>
      <p className={styles.hint} role="status">
        Browser permission: <strong>{permissionLabel}</strong>
        {status ? ` · ${status}` : ""}
      </p>
      <div className={styles.actions}>
        {permission !== "granted" && permission !== "unsupported" && (
          <button
            type="button"
            className={styles.primary}
            disabled={pending || permission === "denied"}
            onClick={() => void requestPermission()}
          >
            <IconBell size={18} aria-hidden="true" />
            Allow notifications
          </button>
        )}
        {permission === "granted" && (
          <button
            type="button"
            className={styles.button}
            disabled={pending}
            onClick={sendTest}
          >
            Send test notification
          </button>
        )}
      </div>
      <div>
        <h3 style={{ marginBottom: 8 }}>Scheduled reminders</h3>
        {reminders.length === 0 ? (
          <p className={styles.hint}>
            No reminders set yet. Edit a habit or checklist check-in to add a
            reminder time.
          </p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6 }}>
            {reminders.map((reminder) => (
              <li key={reminder.id} className={styles.hint}>
                <strong style={{ color: "var(--foreground)" }}>
                  {formatReminderTime(reminder.time)}
                </strong>{" "}
                — {reminder.habitName}
                {reminder.label ? ` (${reminder.label})` : ""}
                {reminder.completedToday ? " · done today" : ""}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
