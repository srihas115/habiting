import { z } from "zod";
import { daysBetween, nextLocalDate } from "../../domain/dates";
import { isHabitIcon } from "../habit-icons/values";

/**
 * Quit tracking (MVP-11). Pure rules, no React or storage.
 *
 * - Automatic quits count completed local calendar days since the current run
 *   started (start or last slip); starting today is 0 days. Success is
 *   presumed until a slip is logged, not verified.
 * - Daily check-in quits count consecutive confirmed local dates. Today being
 *   unconfirmed keeps yesterday's streak (pending); a whole missed date breaks
 *   the run but is "missed", never a slip.
 * - Slips ("Start again") are kept forever with their UTC instant and local
 *   date; bests and earned milestones are derived from all runs, so a slip
 *   never removes them.
 */
const date = z.string().refine((value) => {
  try {
    nextLocalDate(value);
    return true;
  } catch {
    return false;
  }
});
const event = z.strictObject({ at: z.iso.datetime(), date });
export const quitModes = ["automatic", "checkin"] as const;
export type QuitMode = (typeof quitModes)[number];
export const quitInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  icon: z.string().refine(isHabitIcon).optional(),
});
export type QuitInput = z.infer<typeof quitInputSchema>;
export const quitSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  icon: z.string().refine(isHabitIcon).optional(),
  hidden: z.boolean().optional(),
  folderId: z.uuid().optional(),
  mode: z.enum(quitModes),
  createdAt: z.iso.datetime(),
  /** When the first run began (may be backdated for automatic quits). */
  start: event,
  /** Every logged slip, oldest first. Each one starts a new run. */
  resets: z.array(event).max(10_000),
  /** Confirmed local dates (daily check-in mode), ascending. */
  checkins: z.array(date).max(20_000),
  /** Deleted periods: untracked from `from` until `until` (exclusive). */
  deleted: z
    .array(z.strictObject({ from: date, until: date.nullable() }))
    .max(1000),
});
export type Quit = z.infer<typeof quitSchema>;

export const MILESTONES = [1, 3, 7, 14, 21, 30, 45, 60, 90, 180, 365] as const;

/** Structural checks beyond the schema; returns false for inconsistent data. */
export function quitIsConsistent(quit: Quit) {
  let previous = quit.start;
  for (const reset of quit.resets) {
    if (reset.at < previous.at || reset.date < previous.date) return false;
    previous = reset;
  }
  for (const [index, day] of quit.checkins.entries())
    if (day < quit.start.date || (index && day <= quit.checkins[index - 1]))
      return false;
  if (quit.mode === "automatic" && quit.checkins.length) return false;
  for (const [index, period] of quit.deleted.entries()) {
    const before = quit.deleted[index - 1];
    if (
      (period.until !== null && period.until <= period.from) ||
      (before && (before.until === null || before.until > period.from)) ||
      (period.until === null && index !== quit.deleted.length - 1)
    )
      return false;
  }
  return true;
}

export const isQuitDeleted = (quit: Quit) =>
  quit.deleted.at(-1)?.until === null;

function deletedOn(quit: Quit, day: string) {
  return quit.deleted.some(
    (period) => period.from <= day && (!period.until || day < period.until),
  );
}

export type QuitDayState =
  "untracked" | "confirmed" | "presumed" | "pending" | "missed" | "reset";

export function quitDayState(
  quit: Quit,
  day: string,
  today: string,
): QuitDayState {
  if (day > today || day < quit.start.date || deletedOn(quit, day))
    return "untracked";
  if (quit.resets.some((reset) => reset.date === day)) return "reset";
  if (quit.mode === "automatic") return "presumed";
  if (quit.checkins.includes(day)) return "confirmed";
  return day === today ? "pending" : "missed";
}

const previousDay = (day: string) => {
  const value = new Date(`${day}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() - 1);
  return value.toISOString().slice(0, 10);
};

export const runStart = (quit: Quit) => quit.resets.at(-1) ?? quit.start;

/** Current streak in days. */
export function currentDays(quit: Quit, today: string) {
  if (quit.mode === "automatic")
    return Math.max(0, daysBetween(runStart(quit).date, today));
  const floor = quit.resets.at(-1)?.date;
  let day = quit.checkins.includes(today) ? today : previousDay(today);
  let count = 0;
  while (
    (!floor || day > floor) &&
    quitDayState(quit, day, today) === "confirmed"
  ) {
    count++;
    day = previousDay(day);
  }
  return count;
}

/** Longest run ever, including the current one. Slips never lower it. */
export function bestDays(quit: Quit, today: string) {
  if (quit.mode === "automatic") {
    const starts = [quit.start, ...quit.resets];
    return Math.max(
      0,
      ...starts.map((start, index) =>
        daysBetween(start.date, starts[index + 1]?.date ?? today),
      ),
    );
  }
  let best = 0;
  let run = 0;
  let last: string | null = null;
  for (const day of quit.checkins) {
    if (quitDayState(quit, day, today) !== "confirmed") {
      run = 0;
      last = null;
      continue;
    }
    run = last !== null && previousDay(day) === last ? run + 1 : 1;
    last = day;
    best = Math.max(best, run);
  }
  return best;
}

export function nextMilestone(days: number) {
  return MILESTONES.find((milestone) => milestone > days) ?? null;
}
export function earnedMilestones(best: number) {
  return MILESTONES.filter((milestone) => milestone <= best);
}

/** Completed successful days and distinct slip days so far. */
export function quitTotals(quit: Quit, today: string) {
  let successful = 0;
  let day = quit.start.date;
  const slipDays = new Set(quit.resets.map((reset) => reset.date));
  while (day < today) {
    const state = quitDayState(quit, day, today);
    if (state === "confirmed" || state === "presumed") successful++;
    day = nextLocalDate(day);
  }
  if (quitDayState(quit, today, today) === "confirmed") successful++;
  return { successful, slips: slipDays.size };
}

/**
 * Share of tracked quits on track for a date, for the Progress calendar.
 * Untracked and still-pending check-ins are left out; missed check-ins and
 * slip days count as not on track (a missed check-in is not a slip). This is
 * the provisional DEC-02 definition.
 */
export function quitDaySummary(
  quits: readonly Quit[],
  day: string,
  today: string,
) {
  let total = 0;
  let onTrack = 0;
  for (const quit of quits) {
    if (quit.hidden) continue;
    const state = quitDayState(quit, day, today);
    if (state === "untracked" || state === "pending") continue;
    total++;
    if (state === "confirmed" || state === "presumed") onTrack++;
  }
  return {
    score: total ? (100 * onTrack) / total : null,
    onTrack,
    total,
  };
}
