export const TIMER_SESSION_KEY = "habiting.timer-session.v1";

export type PersistedTimerSession = {
  habitId: string;
  date: string;
  /** Seconds already accumulated before the current running segment. */
  baseSeconds: number;
  /** Epoch ms when the current running segment began, or null if paused. */
  startedAtMs: number | null;
};

/** Formats whole seconds as "MM:SS" or "H:MM:SS". */
export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  if (hours > 0) return `${hours}:${mm}:${ss}`;
  return `${mm}:${ss}`;
}

/** Formats local wall-clock time as clean iOS-style "9:41" (or "9:41:05" if desired). */
export function formatClockTime(nowMs: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date(nowMs))
    .replace(/^24:/, "00:");
}

export function elapsedFromSession(
  session: PersistedTimerSession,
  nowMs: number,
): number {
  const runningDelta =
    session.startedAtMs === null
      ? 0
      : Math.max(0, Math.floor((nowMs - session.startedAtMs) / 1000));
  return Math.max(0, session.baseSeconds + runningDelta);
}

export function readTimerSession(
  habitId: string,
  date: string,
): PersistedTimerSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TIMER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerSession>;
    if (
      parsed.habitId !== habitId ||
      parsed.date !== date ||
      typeof parsed.baseSeconds !== "number" ||
      !Number.isFinite(parsed.baseSeconds)
    ) {
      return null;
    }
    return {
      habitId,
      date,
      baseSeconds: Math.max(0, Math.floor(parsed.baseSeconds)),
      startedAtMs:
        typeof parsed.startedAtMs === "number" &&
        Number.isFinite(parsed.startedAtMs)
          ? parsed.startedAtMs
          : null,
    };
  } catch {
    return null;
  }
}

export function writeTimerSession(session: PersistedTimerSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) window.localStorage.removeItem(TIMER_SESSION_KEY);
    else
      window.localStorage.setItem(TIMER_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}
