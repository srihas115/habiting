import { progressFraction } from "../../domain/scoring";
import { intervalStatusOn } from "../local-tracker/interval";
import {
  habitStartedDate,
  settingsOn,
  shiftDate,
  type LocalHabit,
  type TrackerData,
} from "../local-tracker/model";

export type HabitActivityDay = {
  date: string;
  /** null means the habit was not active or not due on this date. */
  fraction: number | null;
  count: number | null;
  target: number | null;
  unit: string;
  recorded: boolean;
  level: number | null;
};

/** A rolling 365 local dates, preserving each date's settings, intervals, and archive gaps. */
export function habitActivity(
  habit: LocalHabit,
  progress: TrackerData["progress"],
  today: string,
) {
  const start = shiftDate(today, -364);
  const entries = new Map(
    progress
      .filter((entry) => entry.habitId === habit.id)
      .map((entry) => [entry.date, entry]),
  );
  const completedDates = progress
    .filter(
      (entry) =>
        entry.habitId === habit.id && entry.count >= entry.targetSnapshot,
    )
    .map((entry) => entry.date);
  const startedDate = habitStartedDate(habit.id, progress);
  const days: HabitActivityDay[] = Array.from({ length: 365 }, (_, i) => {
    const date = shiftDate(start, i);
    const settings = settingsOn(habit, date);
    if (!settings?.active || startedDate === null || date < startedDate)
      return {
        date,
        fraction: null,
        count: null,
        target: null,
        unit: "",
        recorded: false,
        level: null,
      };
    if (settings.trackingType === "interval" && settings.interval) {
      const prior = completedDates.filter((d) => d < date);
      if (!intervalStatusOn(settings.interval, date, prior).due) {
        return {
          date,
          fraction: null,
          count: null,
          target: null,
          unit: "",
          recorded: false,
          level: null,
        };
      }
    }
    const entry = entries.get(date);
    const count = entry?.count ?? 0;
    const fraction = progressFraction(
      settings.trackingType === "interval"
        ? { type: "interval", count, target: settings.target }
        : settings.trackingType === "boolean"
          ? { type: "boolean", count, target: 1 }
          : settings.trackingType === "checklist"
            ? { type: "checklist", count, target: settings.target }
            : settings.trackingType === "timer"
              ? { type: "timer", count, target: settings.target }
              : { type: "counter", count, target: settings.target },
    );
    return {
      date,
      fraction,
      count,
      target: settings.target,
      unit: settings.unit,
      recorded: Boolean(entry),
      level: Math.ceil(fraction * 4),
    };
  });
  const lead = new Date(`${start}T12:00:00Z`).getUTCDay();
  const cells: (HabitActivityDay | null)[] = [
    ...Array<null>(lead).fill(null),
    ...days,
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  );
  const tracked = days.filter((day) => day.fraction !== null);
  return {
    start,
    days,
    weeks,
    tracked: tracked.length,
    withProgress: tracked.filter((day) => day.fraction! > 0).length,
    complete: tracked.filter((day) => day.fraction === 1).length,
    average: tracked.length
      ? (100 * tracked.reduce((sum, day) => sum + day.fraction!, 0)) /
        tracked.length
      : null,
  };
}

export function describeHabitDay(day: HabitActivityDay) {
  if (day.fraction === null) return `${day.date}: not tracked`;
  return `${day.date}: ${day.count} / ${day.target}${day.unit ? ` ${day.unit}` : ""}, ${(100 * day.fraction).toFixed(2)}%${!day.recorded ? ", no progress recorded" : ""}`;
}
