import { shiftDate } from "../local-tracker/model";
import {
  bestDays,
  quitDayState,
  type Quit,
  type QuitDayState,
} from "../quit/model";

export type QuitActivityDay = {
  date: string;
  state: QuitDayState;
};

/** Rolling 365 local dates of quit history, preserving untracked, on-track, missed, and relapse days. */
export function quitActivity(quit: Quit, today: string) {
  const start = shiftDate(today, -364);
  const days: QuitActivityDay[] = Array.from({ length: 365 }, (_, i) => {
    const date = shiftDate(start, i);
    return { date, state: quitDayState(quit, date, today) };
  });
  const lead = new Date(`${start}T12:00:00Z`).getUTCDay();
  const cells: (QuitActivityDay | null)[] = [
    ...Array<null>(lead).fill(null),
    ...days,
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  );
  const onTrack = days.filter(
    (day) => day.state === "confirmed" || day.state === "presumed",
  ).length;
  const resets = days.filter((day) => day.state === "reset").length;
  const missed = days.filter((day) => day.state === "missed").length;
  return {
    start,
    days,
    weeks,
    onTrack,
    resets,
    missed,
    best: bestDays(quit, today),
  };
}

export function describeQuitDay(day: QuitActivityDay) {
  switch (day.state) {
    case "confirmed":
      return `${day.date}: on track (confirmed)`;
    case "presumed":
      return `${day.date}: on track`;
    case "pending":
      return `${day.date}: pending check-in`;
    case "missed":
      return `${day.date}: missed check-in`;
    case "reset":
      return `${day.date}: relapse logged`;
    case "untracked":
      return `${day.date}: not tracked`;
  }
}
