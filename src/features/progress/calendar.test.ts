import { describe, expect, it } from "vitest";
import { applyCommand, emptyTracker } from "../local-tracker/model";
import {
  firstMonth,
  monthDays,
  monthSummary,
  monthWeeks,
  shiftMonth,
} from "./calendar";

let sequence = 0;
const id = () =>
  `00000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
const now = new Date("2026-12-21T18:00:00Z");

describe("month calendar", () => {
  it("lays out Sunday-first weeks with blanks around the month", () => {
    const weeks = monthWeeks("2026-12");
    // 1 December 2026 is a Tuesday.
    expect(weeks[0]).toEqual([
      null,
      null,
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.at(-1)).toEqual([
      "2026-12-27",
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      null,
      null,
    ]);
    expect(monthWeeks("2028-02").flat().filter(Boolean)).toHaveLength(29);
    // March 2026 includes the US DST change; labels never skip or repeat.
    const march = monthWeeks("2026-03").flat().filter(Boolean);
    expect(new Set(march).size).toBe(31);
  });
  it("moves across year boundaries", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
  it("keeps untracked, zero and future days distinct and averages only tracked days", () => {
    let data = emptyTracker("America/Chicago", now);
    data = applyCommand(
      data,
      {
        type: "add",
        expectedToday: "2026-12-21",
        input: { name: "Read", trackingType: "counter", target: 3, unit: "" },
      },
      { now, id },
    );
    const habitId = data.habits[0].id;
    data = applyCommand(
      data,
      {
        type: "delta",
        habitId,
        date: "2026-12-21",
        delta: 1,
        expectedToday: "2026-12-21",
      },
      { now, id },
    );
    const days = monthDays(data, "2026-12", "2026-12-23");
    const byDate = Object.fromEntries(days.map((day) => [day.date, day]));
    expect(byDate["2026-12-20"].score).toBeNull(); // before the habit existed
    expect(byDate["2026-12-21"].score).toBeCloseTo(100 / 3, 10);
    expect(byDate["2026-12-22"].score).toBe(0); // eligible, no progress
    expect(byDate["2026-12-24"].future).toBe(true);
    const summary = monthSummary(days);
    expect(summary.tracked).toBe(3);
    expect(summary.average).toBeCloseTo(100 / 9, 10);
    expect(summary.perfect).toBe(0);
    expect(firstMonth(data, "2026-11-30", "2026-12-23")).toBe("2026-11");
    expect(firstMonth(data, null, "2026-12-23")).toBe("2026-12");
  });
});
