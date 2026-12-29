/** Immutable input for one eligible habit/day; historical callers supply that day's target. */
export type HabitProgress =
  | { type: "boolean"; count: number; target: 1 }
  | { type: "counter"; count: number; target: number }
  | { type: "checklist"; count: number; target: number }
  | { type: "timer"; count: number; target: number }
  | { type: "interval"; count: number; target: number };

export function progressFraction(progress: HabitProgress): number {
  if (!Number.isSafeInteger(progress.target) || progress.target <= 0) {
    throw new RangeError("Target must be a positive safe integer");
  }
  if (!Number.isSafeInteger(progress.count)) {
    throw new RangeError("Progress must be a safe integer");
  }
  if (
    progress.type !== "boolean" &&
    progress.type !== "counter" &&
    progress.type !== "checklist" &&
    progress.type !== "timer" &&
    progress.type !== "interval"
  ) {
    throw new TypeError("Unknown tracking type");
  }
  if (progress.type === "boolean" && progress.target !== 1) {
    throw new RangeError("Boolean target must be one");
  }
  return Math.min(1, Math.max(0, progress.count / progress.target));
}

/** Recompute from raw counts. No eligible habits means there is no daily score. */
export function dailyProgress(habits: readonly HabitProgress[]) {
  if (!habits.length) return { score: null, completed: 0, total: 0 };
  const fractions = habits.map(progressFraction);
  return {
    score: Math.min(
      100,
      Math.max(
        0,
        100 *
          (fractions.reduce((sum, value) => sum + value, 0) / fractions.length),
      ),
    ),
    completed: fractions.filter((value) => value === 1).length,
    total: habits.length,
  };
}
