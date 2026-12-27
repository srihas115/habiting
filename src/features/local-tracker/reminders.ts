import { dayView, type TrackerData } from "./model";

export type ScheduledReminder = {
  id: string;
  habitId: string;
  itemId?: string;
  habitName: string;
  label?: string;
  /** 24-hour "HH:mm" time in the account's IANA timezone. */
  time: string;
  completedToday: boolean;
};

const SENT_KEY = "habiting.reminders-sent.v1";

/** Formats the current instant as 24-hour "HH:mm" in the given IANA timezone. */
export function localTimeHHMM(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hour = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";
  return `${hour === "24" ? "00" : hour}:${minute}`;
}

/** Formats "HH:mm" into a short readable label like "8:00 AM". */
export function formatReminderTime(time: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return time;
  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute} ${suffix}`;
}

/**
 * Collects active, non-hidden habit and checklist-item reminders for `today`.
 * Hidden habits are excluded so their names never leak into OS notifications.
 */
export function collectReminders(
  data: TrackerData,
  today: string,
): ScheduledReminder[] {
  const reminders: ScheduledReminder[] = [];
  for (const row of dayView(data, today).rows) {
    const { habit, settings, entry, fraction } = row;
    if (settings.trackingType === "checklist") {
      const checked = new Set(entry?.checkedItems ?? []);
      for (const item of settings.items ?? []) {
        if (!item.reminderTime) continue;
        reminders.push({
          id: `${habit.id}:${item.id}`,
          habitId: habit.id,
          itemId: item.id,
          habitName: habit.name,
          label: item.label,
          time: item.reminderTime,
          completedToday: checked.has(item.id),
        });
      }
    } else if (settings.reminderTime) {
      reminders.push({
        id: habit.id,
        habitId: habit.id,
        habitName: habit.name,
        time: settings.reminderTime,
        completedToday: fraction >= 1,
      });
    }
  }
  return reminders.sort((a, b) =>
    a.time === b.time
      ? a.habitName.localeCompare(b.habitName)
      : a.time.localeCompare(b.time),
  );
}

/** Returns reminders whose time matches `nowHHMM`, are incomplete today, and have not yet been sent. */
export function dueReminders(
  reminders: readonly ScheduledReminder[],
  today: string,
  nowHHMM: string,
  sentKeys: ReadonlySet<string>,
): ScheduledReminder[] {
  return reminders.filter(
    (reminder) =>
      !reminder.completedToday &&
      reminder.time === nowHHMM &&
      !sentKeys.has(`${reminder.id}:${today}:${reminder.time}`),
  );
}

export function readSentReminders(today: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(SENT_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (item): item is string =>
          typeof item === "string" && item.includes(`:${today}:`),
      ),
    );
  } catch {
    return new Set();
  }
}

export function writeSentReminders(keys: ReadonlySet<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SENT_KEY, JSON.stringify([...keys]));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function reminderNotificationContent(reminder: ScheduledReminder): {
  title: string;
  body: string;
} {
  if (reminder.label) {
    return {
      title: `${reminder.habitName} — ${reminder.label}`,
      body: "Time for this check-in.",
    };
  }
  return {
    title: reminder.habitName,
    body: "Time to log today’s progress.",
  };
}
