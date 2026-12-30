import { describe, expect, it } from "vitest";
import { commandSchema } from "../cloud-tracker/contracts";
import { applyCommand, emptyTracker } from "../local-tracker/model";
import {
  firstHabitOrQuitDate,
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

  it("derives the birthday date from the earliest real action across habits and quits", () => {
    const setupNow = new Date("2026-12-26T18:00:00Z");
    let data = emptyTracker("America/Chicago", setupNow);
    expect(firstHabitOrQuitDate(data)).toBeNull();

    // Writing down a habit without checking it does not trigger a birthday.
    data = applyCommand(
      data,
      {
        type: "add",
        expectedToday: "2026-12-26",
        input: { name: "Water", trackingType: "boolean", target: 1, unit: "" },
      },
      { now: setupNow, id },
    );
    const habitId = data.habits[0].id;
    expect(firstHabitOrQuitDate(data)).toBeNull();

    // Checking by accident sets the birthday; unchecking clears it again.
    data = applyCommand(
      data,
      {
        type: "check",
        expectedToday: "2026-12-26",
        habitId,
        date: "2026-12-26",
        checked: true,
        expectedVersion: 0,
      },
      { now: setupNow, id },
    );
    expect(firstHabitOrQuitDate(data)).toBe("2026-12-26");
    data = applyCommand(
      data,
      {
        type: "check",
        expectedToday: "2026-12-26",
        habitId,
        date: "2026-12-26",
        checked: false,
        expectedVersion: 1,
      },
      { now: setupNow, id },
    );
    expect(firstHabitOrQuitDate(data)).toBeNull();

    // A later automatic quit takes priority over the still-unstarted habit.
    const later = new Date("2026-12-29T18:00:00Z");
    data = applyCommand(
      data,
      {
        type: "quitAdd",
        expectedToday: "2026-12-29",
        mode: "automatic",
        input: { name: "Sugar" },
      },
      { now: later, id },
    );
    expect(firstHabitOrQuitDate(data)).toBe("2026-12-29");

    // A backdated quit moves the birthday earlier and unlocks paging to its month.
    data = applyCommand(
      data,
      {
        type: "quitAdd",
        expectedToday: "2026-12-29",
        mode: "automatic",
        startedAt: "2026-11-15T18:00:00.000Z",
        input: { name: "Soda" },
      },
      { now: later, id },
    );
    expect(firstHabitOrQuitDate(data)).toBe("2026-11-15");
    expect(firstMonth(data, "2026-12-26", "2026-12-29")).toBe("2026-11");
  });

  it("persists habitRingColors preference and validates cloud command", () => {
    let data = emptyTracker("UTC", now);
    const command = commandSchema.parse({
      type: "preferences",
      habitRingColors: "classic",
      expectedToday: "2026-12-21",
    });
    expect(command.type).toBe("preferences");
    data = applyCommand(
      data,
      {
        type: "preferences",
        habitRingColors: "classic",
        expectedToday: "2026-12-21",
      },
      { now, id },
    );
    expect(data.preferences?.habitRingColors).toBe("classic");

    data = applyCommand(
      data,
      {
        type: "preferences",
        habitRingColors: "theme",
        expectedToday: "2026-12-21",
      },
      { now, id },
    );
    expect(data.preferences?.habitRingColors).toBe("theme");
  });
});
