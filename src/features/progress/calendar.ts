import {
  dayView,
  habitStartedDate,
  shiftDate,
  type TrackerData,
} from "../local-tracker/model";
import { quitDaySummary } from "../quit/model";

/** "YYYY-MM" month label for a local calendar date. */
export const monthOf = (day: string) => day.slice(0, 7);

export function shiftMonth(month: string, delta: number) {
  const [year, index] = month.split("-").map(Number);
  const value = new Date(Date.UTC(year, index - 1 + delta, 1));
  return value.toISOString().slice(0, 7);
}

/**
 * Sunday-first weeks covering a month. Pure calendar-label arithmetic (no
 * elapsed hours), so DST and time zones never move a day.
 */
export function monthWeeks(month: string): (string | null)[][] {
  const [year, index] = month.split("-").map(Number);
  const first = `${month}-01`;
  const length = new Date(Date.UTC(year, index, 0)).getUTCDate();
  const lead = new Date(Date.UTC(year, index - 1, 1)).getUTCDay();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length }, (_, day) => shiftDate(first, day)),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7),
  );
}

export type CalendarDay = {
  date: string;
  /** null: no eligible habits that day (untracked), distinct from 0%. */
  score: number | null;
  completed: number;
  total: number;
  future: boolean;
  /** Share of tracked quits on track; null when no quit was tracked. */
  quitScore: number | null;
  quitOnTrack: number;
  quitTotal: number;
};

export function monthDays(
  data: TrackerData,
  month: string,
  today: string,
): CalendarDay[] {
  return monthWeeks(month)
    .flat()
    .filter((date): date is string => date !== null)
    .map((date) => {
      const none = { quitScore: null, quitOnTrack: 0, quitTotal: 0 };
      if (date > today)
        return {
          date,
          score: null,
          completed: 0,
          total: 0,
          future: true,
          ...none,
        };
      const { score, completed, total } = dayView(data, date);
      const quits = quitDaySummary(data.quits ?? [], date, today);
      return {
        date,
        score,
        completed,
        total,
        future: false,
        quitScore: quits.score,
        quitOnTrack: quits.onTrack,
        quitTotal: quits.total,
      };
    });
}

/** Mean of tracked days' scores; untracked and future days are excluded. */
export function monthSummary(days: readonly CalendarDay[]) {
  const tracked = days.filter((day) => !day.future && day.score !== null);
  return {
    tracked: tracked.length,
    average: tracked.length
      ? tracked.reduce((sum, day) => sum + day.score!, 0) / tracked.length
      : null,
    perfect: tracked.filter((day) => day.score === 100).length,
    quitAverage: (() => {
      const quitDays = days.filter((day) => day.quitScore !== null);
      return quitDays.length
        ? quitDays.reduce((sum, day) => sum + day.quitScore!, 0) /
            quitDays.length
        : null;
    })(),
  };
}

/**
 * Earliest local calendar date of a real action across all habits and quits.
 * Unstarted habits (no day with count > 0) and unconfirmed check-in quits
 * contribute nothing so they never trigger an early birthday badge.
 */
export function firstHabitOrQuitDate(data: TrackerData): string | null {
  const dates: string[] = [];
  for (const habit of data.habits) {
    const started = habitStartedDate(habit.id, data.progress);
    if (started) dates.push(started);
  }
  for (const quit of data.quits ?? []) {
    if (quit.mode === "automatic") {
      dates.push(quit.start.date);
    } else if (quit.checkins.length > 0) {
      dates.push(quit.checkins[0]);
    }
    for (const reset of quit.resets) {
      dates.push(reset.date);
    }
  }
  if (!dates.length) return null;
  return dates.reduce((earliest, current) =>
    current < earliest ? current : earliest,
  );
}

/** Earliest month worth showing: tracking start, first action, or quit start. */
export function firstMonth(
  data: TrackerData,
  since: string | null,
  today: string,
) {
  const firstActivity = firstHabitOrQuitDate(data);
  const dates = [
    today,
    ...(since ? [since] : []),
    ...(firstActivity ? [firstActivity] : []),
    ...(data.quits ?? []).map((quit) => quit.start.date),
  ];
  return monthOf(dates.reduce((a, b) => (b < a ? b : a)));
}
