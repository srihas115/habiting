import { describe, expect, it } from "vitest";
import { applyCommand, emptyTracker } from "../local-tracker/model";
import {
  dayOfYear,
  daysInYear,
  formatYearlyGoalProgress,
  yearlyPace,
  yearlySummary,
} from "./model";

let sequence = 0;
const id = () =>
  `00000000-0000-4000-9000-${String(++sequence).padStart(12, "0")}`;
const now = new Date("2026-07-02T18:00:00Z");

describe("yearly progress goals", () => {
  it("computes day-of-year and leap years cleanly", () => {
    expect(daysInYear(2026)).toBe(365);
    expect(daysInYear(2028)).toBe(366);
    expect(dayOfYear("2026-01-01")).toBe(1);
    expect(dayOfYear("2026-12-31")).toBe(365);
    expect(dayOfYear("2028-12-31")).toBe(366);
  });

  it("reports ahead, on-pace, behind, complete, ended, and upcoming states", () => {
    // Mid-year (day 183 of 365 -> expected ~10.03 of 20 books)
    expect(
      yearlyPace({ year: 2026, count: 10, target: 20 }, "2026-07-02").state,
    ).toBe("on-pace");
    expect(
      yearlyPace({ year: 2026, count: 12, target: 20 }, "2026-07-02").state,
    ).toBe("ahead");
    expect(
      yearlyPace({ year: 2026, count: 8, target: 20 }, "2026-07-02").state,
    ).toBe("behind");
    expect(
      yearlyPace({ year: 2026, count: 20, target: 20 }, "2026-07-02").state,
    ).toBe("complete");
    expect(
      yearlyPace({ year: 2025, count: 18, target: 20 }, "2026-07-02").state,
    ).toBe("ended");
    expect(
      yearlyPace({ year: 2027, count: 0, target: 20 }, "2026-07-02").state,
    ).toBe("upcoming");
  });

  it("supports add, delta, setCount, edit, delete, and showYearlyTab preference", () => {
    let data = emptyTracker("America/Chicago", now);
    data = applyCommand(
      data,
      {
        type: "yearlyAdd",
        expectedToday: "2026-07-02",
        input: {
          name: "Read books",
          year: 2026,
          target: 20,
          unit: "books",
          count: 5,
          notes: "Dune, Atomic Habits",
        },
      },
      { now, id },
    );
    expect(data.yearlyGoals).toHaveLength(1);
    const goalId = data.yearlyGoals![0].id;
    expect(formatYearlyGoalProgress(data.yearlyGoals![0])).toBe("5 / 20 books");

    data = applyCommand(
      data,
      { type: "yearlyDelta", expectedToday: "2026-07-02", goalId, delta: 1 },
      { now, id },
    );
    expect(data.yearlyGoals![0].count).toBe(6);

    data = applyCommand(
      data,
      {
        type: "yearlySetCount",
        expectedToday: "2026-07-02",
        goalId,
        count: 25,
      },
      { now, id },
    );
    expect(data.yearlyGoals![0].count).toBe(25);

    const summary = yearlySummary(data.yearlyGoals!);
    expect(summary).toEqual({ total: 1, completed: 1, average: 100 });

    data = applyCommand(
      data,
      {
        type: "yearlyEdit",
        expectedToday: "2026-07-02",
        goalId,
        input: {
          name: "Read nonfiction",
          year: 2026,
          target: 24,
          unit: "books",
          count: 12,
        },
      },
      { now, id },
    );
    expect(data.yearlyGoals![0].name).toBe("Read nonfiction");
    expect(data.yearlyGoals![0].notes).toBeUndefined();
    expect(yearlySummary(data.yearlyGoals!).average).toBeCloseTo(50, 5);

    data = applyCommand(
      data,
      {
        type: "preferences",
        expectedToday: "2026-07-02",
        showYearlyTab: false,
      },
      { now, id },
    );
    expect(data.preferences?.showYearlyTab).toBe(false);

    data = applyCommand(
      data,
      { type: "yearlyDelete", expectedToday: "2026-07-02", goalId },
      { now, id },
    );
    expect(data.yearlyGoals).toHaveLength(0);
  });
});
