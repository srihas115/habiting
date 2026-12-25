import { progressFraction } from "../../domain/scoring";
import { currentDays, nextMilestone, runStart, type Quit } from "../quit/model";
import type { LocalHabit, SortPreference } from "./model";

export const defaultSortPreference: SortPreference = {
  by: "custom",
  order: "asc",
};

function applyOrder<T>(items: T[], order: SortPreference["order"]): T[] {
  return order === "desc" ? [...items].reverse() : items;
}

export function sortHabits<
  T extends { habit: LocalHabit; count: number; target: number },
>(rows: T[], sort: SortPreference, moveCompletedToBottom = false): T[] {
  let sorted: T[];
  if (sort.by === "custom") {
    sorted = applyOrder(rows, sort.order);
  } else {
    const indexed = rows.map((row, index) => ({ row, index }));
    indexed.sort((a, b) => {
      let diff: number;
      if (sort.by === "start") {
        diff = a.row.habit.createdAt.localeCompare(b.row.habit.createdAt);
      } else if (sort.by === "progress") {
        diff =
          progressFraction({
            type: "counter",
            count: a.row.count,
            target: a.row.target,
          }) -
          progressFraction({
            type: "counter",
            count: b.row.count,
            target: b.row.target,
          });
      } else {
        diff = a.row.habit.name.localeCompare(b.row.habit.name, undefined, {
          sensitivity: "base",
        });
      }
      if (diff !== 0) return sort.order === "desc" ? -diff : diff;
      return a.index - b.index;
    });
    sorted = indexed.map((entry) => entry.row);
  }
  if (!moveCompletedToBottom) return sorted;
  const incomplete: T[] = [];
  const complete: T[] = [];
  for (const row of sorted) {
    if (
      progressFraction({
        type: "counter",
        count: row.count,
        target: row.target,
      }) === 1
    ) {
      complete.push(row);
    } else {
      incomplete.push(row);
    }
  }
  return [...incomplete, ...complete];
}

function quitGoalProgress(
  quit: Quit,
  today: string,
  nowMs: number,
): { fraction: number; days: number } {
  const days = currentDays(quit, today);
  const next = nextMilestone(days);
  if (!next) return { fraction: 1, days };
  if (quit.mode === "automatic") {
    const elapsedDays = Math.max(
      0,
      (nowMs - Date.parse(runStart(quit).at)) / 86_400_000,
    );
    return { fraction: Math.min(1, elapsedDays / next), days: elapsedDays };
  }
  return { fraction: days / next, days };
}

export function sortQuits(
  quits: Quit[],
  sort: SortPreference,
  today: string,
  clockOffset = 0,
): Quit[] {
  let sorted: Quit[];
  if (sort.by === "custom") {
    sorted = applyOrder(quits, sort.order);
  } else {
    const nowMs = Date.now() + clockOffset;
    const indexed = quits.map((quit, index) => ({ quit, index }));
    indexed.sort((a, b) => {
      let diff: number;
      if (sort.by === "start") {
        diff = a.quit.start.at.localeCompare(b.quit.start.at);
      } else if (sort.by === "progress") {
        const pa = quitGoalProgress(a.quit, today, nowMs);
        const pb = quitGoalProgress(b.quit, today, nowMs);
        diff = pa.fraction - pb.fraction || pa.days - pb.days;
      } else {
        diff = a.quit.name.localeCompare(b.quit.name, undefined, {
          sensitivity: "base",
        });
      }
      if (diff !== 0) return sort.order === "desc" ? -diff : diff;
      return a.index - b.index;
    });
    sorted = indexed.map((entry) => entry.quit);
  }
  const manual = sorted.filter((quit) => quit.mode === "checkin");
  const automatic = sorted.filter((quit) => quit.mode === "automatic");
  return [...manual, ...automatic];
}

export function moveId(
  ids: string[],
  id: string,
  direction: "up" | "down",
): string[] {
  const index = ids.indexOf(id);
  if (index === -1) return ids;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= ids.length) return ids;
  const next = [...ids];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
