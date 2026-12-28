import { z } from "zod";
import { isHabitIcon } from "../habit-icons/values";

export const YEARLY_MIN_YEAR = 2000;
export const YEARLY_MAX_YEAR = 2100;
export const YEARLY_MAX_TARGET = 1_000_000;

export const yearlyGoalInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  icon: z.string().max(16_000).refine(isHabitIcon).optional(),
  year: z.number().int().min(YEARLY_MIN_YEAR).max(YEARLY_MAX_YEAR),
  target: z.number().int().min(1).max(YEARLY_MAX_TARGET),
  unit: z.string().trim().max(40).default(""),
  count: z.number().int().nonnegative().max(YEARLY_MAX_TARGET).default(0),
  notes: z.string().trim().max(2000).optional(),
});

export const yearlyGoalSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(80),
  icon: z.string().max(16_000).refine(isHabitIcon).optional(),
  year: z.number().int().min(YEARLY_MIN_YEAR).max(YEARLY_MAX_YEAR),
  target: z.number().int().min(1).max(YEARLY_MAX_TARGET),
  unit: z.string().trim().max(40),
  count: z.number().int().nonnegative().max(YEARLY_MAX_TARGET),
  notes: z.string().trim().max(2000).optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type YearlyGoal = z.infer<typeof yearlyGoalSchema>;
export type YearlyGoalInput = z.infer<typeof yearlyGoalInputSchema>;

export function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year: number) {
  return isLeapYear(year) ? 366 : 365;
}

/** 1-indexed day number within its calendar year (1..365 or 1..366). Pure UTC label math. */
export function dayOfYear(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000) + 1;
}

/** Fraction capped at [0, 1] for scoring and progress bars. */
export function yearlyFraction(goal: Pick<YearlyGoal, "count" | "target">) {
  return Math.min(1, Math.max(0, goal.count / goal.target));
}

export type YearlyPace = {
  state: "complete" | "ahead" | "on-pace" | "behind" | "upcoming" | "ended";
  label: string;
  /** Expected share of the year elapsed (0..100) for the current year; null for past/future years. */
  yearElapsedPercent: number | null;
  /** Days remaining in the selected year (including today for current year), or null for past/future. */
  daysLeft: number | null;
  expectedByNow: number | null;
};

export function yearlyPace(
  goal: Pick<YearlyGoal, "year" | "count" | "target">,
  today: string,
): YearlyPace {
  const currentYear = Number(today.slice(0, 4));
  if (goal.year > currentYear) {
    return {
      state: "upcoming",
      label: `Starts Jan 1, ${goal.year}`,
      yearElapsedPercent: null,
      daysLeft: null,
      expectedByNow: null,
    };
  }
  if (goal.year < currentYear) {
    return goal.count >= goal.target
      ? {
          state: "complete",
          label: "Goal reached",
          yearElapsedPercent: null,
          daysLeft: null,
          expectedByNow: null,
        }
      : {
          state: "ended",
          label: `Ended ${goal.year}`,
          yearElapsedPercent: null,
          daysLeft: null,
          expectedByNow: null,
        };
  }

  const totalDays = daysInYear(goal.year);
  const elapsedDays = dayOfYear(today);
  const yearElapsedPercent = (elapsedDays / totalDays) * 100;
  const daysLeft = Math.max(0, totalDays - elapsedDays);
  const expectedByNow = (goal.target * elapsedDays) / totalDays;

  if (goal.count >= goal.target) {
    return {
      state: "complete",
      label: "Goal reached",
      yearElapsedPercent,
      daysLeft,
      expectedByNow,
    };
  }

  // Tolerance of half a unit so integer goals (like 20 books) don't flip harshly every day.
  const diff = goal.count - expectedByNow;
  if (diff >= 0.75) {
    return {
      state: "ahead",
      label: "Ahead of pace",
      yearElapsedPercent,
      daysLeft,
      expectedByNow,
    };
  }
  if (diff <= -0.75) {
    return {
      state: "behind",
      label: "Behind pace",
      yearElapsedPercent,
      daysLeft,
      expectedByNow,
    };
  }
  return {
    state: "on-pace",
    label: "On pace",
    yearElapsedPercent,
    daysLeft,
    expectedByNow,
  };
}

export function yearlySummary(goals: readonly YearlyGoal[]) {
  if (!goals.length) {
    return {
      total: 0,
      completed: 0,
      average: null as number | null,
    };
  }
  const completed = goals.filter((goal) => goal.count >= goal.target).length;
  const average =
    (goals.reduce((sum, goal) => sum + yearlyFraction(goal), 0) /
      goals.length) *
    100;
  return {
    total: goals.length,
    completed,
    average,
  };
}

export function formatYearlyGoalProgress(
  goal: Pick<YearlyGoal, "count" | "target" | "unit">,
) {
  return `${goal.count.toLocaleString()} / ${goal.target.toLocaleString()}${goal.unit ? ` ${goal.unit}` : ""}`;
}
