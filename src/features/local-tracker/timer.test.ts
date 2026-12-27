import { describe, expect, it } from "vitest";
import {
  applyCommand,
  dayView,
  DEFAULT_TIMER_CONFIG,
  emptyTracker,
} from "./model";
import { elapsedFromSession, formatDuration } from "./timer";

const now = new Date("2026-12-27T18:00:00Z");
const day = "2026-12-27";
const id = (() => {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
})();

describe("timer habits", () => {
  it("formats durations cleanly in MM:SS and H:MM:SS", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(75)).toBe("01:15");
    expect(formatDuration(1200)).toBe("20:00");
    expect(formatDuration(3665)).toBe("1:01:05");
  });

  it("computes wall-clock elapsed time accurately across running and paused sessions", () => {
    expect(
      elapsedFromSession(
        { habitId: "a", date: day, baseSeconds: 300, startedAtMs: 1000 },
        61_000,
      ),
    ).toBe(360);
    expect(
      elapsedFromSession(
        { habitId: "a", date: day, baseSeconds: 300, startedAtMs: null },
        61_000,
      ),
    ).toBe(300);
  });

  it("scores timer habits proportionally and caps logged seconds at goal", () => {
    let data = applyCommand(
      emptyTracker("UTC", now),
      {
        type: "add",
        input: {
          name: "Reading",
          trackingType: "timer",
          target: 1200,
          unit: "",
          timer: {
            ...DEFAULT_TIMER_CONFIG,
            holdToExitSeconds: 15,
            pauseOnHidden: true,
            keepLockPastGoal: false,
          },
        },
        expectedToday: day,
      },
      { now, id },
    );
    const habitId = data.habits[0].id;
    expect(dayView(data, day).score).toBeNull();

    // Exit early at 12 minutes -> 60% credit.
    data = applyCommand(
      data,
      {
        type: "setSeconds",
        habitId,
        date: day,
        seconds: 720,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBe(60);

    // Extra time past goal caps daily score at 100%.
    data = applyCommand(
      data,
      {
        type: "setSeconds",
        habitId,
        date: day,
        seconds: 1500,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).rows[0].count).toBe(1200);
    expect(dayView(data, day).score).toBe(100);
  });
});
