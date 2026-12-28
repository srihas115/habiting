import { z } from "zod";

export const intervalModes = ["every_days", "weekly", "rolling"] as const;
export type IntervalMode = (typeof intervalModes)[number];

export const intervalGoalTypes = ["boolean", "counter", "checklist"] as const;
export type IntervalGoalType = (typeof intervalGoalTypes)[number];

export const intervalOffDayModes = ["muted", "hide"] as const;
export type IntervalOffDayVisibility = (typeof intervalOffDayModes)[number];

export const weekdayLabels = [
  { value: 0, short: "S", name: "Sunday" },
  { value: 1, short: "M", name: "Monday" },
  { value: 2, short: "T", name: "Tuesday" },
  { value: 3, short: "W", name: "Wednesday" },
  { value: 4, short: "T", name: "Thursday" },
  { value: 5, short: "F", name: "Friday" },
  { value: 6, short: "S", name: "Saturday" },
] as const;

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function parseUtcDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from `from` to `to` (DST-safe UTC calendar math). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseUtcDate(to) - parseUtcDate(from)) / 86_400_000);
}

/** Shift a YYYY-MM-DD local calendar date by whole days without DST drift. */
export function addCalendarDays(dateStr: string, delta: number): string {
  const dt = new Date(parseUtcDate(dateStr) + delta * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Weekday number (0 = Sunday .. 6 = Saturday) for a YYYY-MM-DD date. */
export function weekdayOf(dateStr: string): number {
  return new Date(parseUtcDate(dateStr)).getUTCDay();
}

export const intervalConfigSchema = z
  .strictObject({
    mode: z.enum(intervalModes),
    intervalDays: z.number().int().min(1).max(365),
    anchorDate: z.string().regex(isoDateRegex),
    daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1).max(7),
    goalType: z.enum(intervalGoalTypes),
    offDays: z.enum(intervalOffDayModes),
  })
  .refine((cfg) => new Set(cfg.daysOfWeek).size === cfg.daysOfWeek.length, {
    message: "Duplicate weekdays are not allowed.",
  });

export type IntervalConfig = z.infer<typeof intervalConfigSchema>;

export function defaultIntervalConfig(anchorDate: string): IntervalConfig {
  return {
    mode: "every_days",
    intervalDays: 3,
    anchorDate,
    daysOfWeek: [1, 3, 5],
    goalType: "boolean",
    offDays: "muted",
  };
}

export function normalizeDaysOfWeek(days: readonly number[]): number[] {
  return Array.from(new Set(days)).sort((a, b) => a - b);
}

export function intervalConfigEqual(
  a?: IntervalConfig,
  b?: IntervalConfig,
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  const aDays = normalizeDaysOfWeek(a.daysOfWeek);
  const bDays = normalizeDaysOfWeek(b.daysOfWeek);
  return (
    a.mode === b.mode &&
    a.intervalDays === b.intervalDays &&
    a.anchorDate === b.anchorDate &&
    a.goalType === b.goalType &&
    a.offDays === b.offDays &&
    aDays.length === bDays.length &&
    aDays.every((day, i) => day === bDays[i])
  );
}

const shortWeekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const shortMonthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatShortDate(dateStr: string): string {
  const dt = new Date(parseUtcDate(dateStr));
  return `${shortWeekdayNames[dt.getUTCDay()]}, ${shortMonthNames[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
}

export function describeIntervalSchedule(config: IntervalConfig): string {
  if (config.mode === "every_days") {
    return config.intervalDays === 1
      ? "Every day"
      : `Every ${config.intervalDays} days`;
  }
  if (config.mode === "rolling") {
    return config.intervalDays === 1
      ? "Daily window"
      : `Rolling ${config.intervalDays}-day window`;
  }
  const days = normalizeDaysOfWeek(config.daysOfWeek);
  if (days.length === 7) return "Every day";
  if (days.length === 5 && days.every((d, i) => d === i + 1)) return "Weekdays";
  if (days.length === 2 && days[0] === 0 && days[1] === 6) return "Weekends";
  return days.map((d) => shortWeekdayNames[d]).join(", ");
}

export interface IntervalStatus {
  /** Whether Option B includes this habit in `date`'s daily score denominator. */
  due: boolean;
  state: "due" | "upcoming" | "covered";
  nextDueDate: string | null;
  coveredUntil: string | null;
  daysUntilDue: number | null;
  /** Calm human-readable status label for the card and Progress view. */
  label: string;
}

/**
 * Evaluate an interval habit on `date`.
 * `completedPriorDates` must contain only dates strictly BEFORE `date` where
 * the habit hit 100% completion (so checking off a habit today never removes
 * it from today's score denominator).
 */
export function intervalStatusOn(
  config: IntervalConfig,
  date: string,
  completedPriorDates: readonly string[],
): IntervalStatus {
  if (config.mode === "every_days") {
    const diff = daysBetween(config.anchorDate, date);
    if (diff < 0) {
      const wait = -diff;
      return {
        due: false,
        state: "upcoming",
        nextDueDate: config.anchorDate,
        coveredUntil: null,
        daysUntilDue: wait,
        label:
          wait === 1
            ? "Due tomorrow"
            : `Starts ${formatShortDate(config.anchorDate)}`,
      };
    }
    const rem = diff % config.intervalDays;
    if (rem === 0) {
      return {
        due: true,
        state: "due",
        nextDueDate: date,
        coveredUntil: null,
        daysUntilDue: 0,
        label: "Due today",
      };
    }
    const wait = config.intervalDays - rem;
    const nextDue = addCalendarDays(date, wait);
    return {
      due: false,
      state: "upcoming",
      nextDueDate: nextDue,
      coveredUntil: null,
      daysUntilDue: wait,
      label: wait === 1 ? "Due tomorrow" : `Due in ${wait} days`,
    };
  }

  if (config.mode === "weekly") {
    const allowed = new Set(config.daysOfWeek);
    if (allowed.has(weekdayOf(date))) {
      return {
        due: true,
        state: "due",
        nextDueDate: date,
        coveredUntil: null,
        daysUntilDue: 0,
        label: "Due today",
      };
    }
    for (let offset = 1; offset <= 7; offset += 1) {
      const candidate = addCalendarDays(date, offset);
      if (allowed.has(weekdayOf(candidate))) {
        return {
          due: false,
          state: "upcoming",
          nextDueDate: candidate,
          coveredUntil: null,
          daysUntilDue: offset,
          label:
            offset === 1
              ? "Due tomorrow"
              : `Due ${shortWeekdayNames[weekdayOf(candidate)]}`,
        };
      }
    }
  }

  // Rolling / sliding window: completed on day `d < date` covers [d, d + N - 1].
  let latestPrior: string | null = null;
  for (const d of completedPriorDates) {
    if (d < date && (latestPrior === null || d > latestPrior)) {
      latestPrior = d;
    }
  }
  if (latestPrior !== null) {
    const elapsed = daysBetween(latestPrior, date);
    if (elapsed > 0 && elapsed < config.intervalDays) {
      const coveredUntil = addCalendarDays(
        latestPrior,
        config.intervalDays - 1,
      );
      const nextDue = addCalendarDays(latestPrior, config.intervalDays);
      const wait = config.intervalDays - elapsed;
      return {
        due: false,
        state: "covered",
        nextDueDate: nextDue,
        coveredUntil,
        daysUntilDue: wait,
        label:
          wait === 1
            ? "Covered through today · due tomorrow"
            : `Covered until ${formatShortDate(coveredUntil)}`,
      };
    }
  }
  return {
    due: true,
    state: "due",
    nextDueDate: date,
    coveredUntil: null,
    daysUntilDue: 0,
    label:
      config.intervalDays === 1
        ? "Due today"
        : `Due today (${config.intervalDays}-day window)`,
  };
}
