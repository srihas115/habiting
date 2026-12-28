import { describe, expect, it } from "vitest";
import {
  addCalendarDays,
  daysBetween,
  describeIntervalSchedule,
  intervalConfigEqual,
  intervalStatusOn,
  weekdayOf,
  type IntervalConfig,
} from "./interval";

describe("interval calendar math", () => {
  it("computes days between DST transitions cleanly", () => {
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(daysBetween("2026-11-01", "2026-11-03")).toBe(2);
    expect(addCalendarDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(weekdayOf("2026-12-27")).toBe(0); // Sunday
  });

  it("evaluates every_days schedules with anchor date", () => {
    const config: IntervalConfig = {
      mode: "every_days",
      intervalDays: 3,
      anchorDate: "2026-12-20",
      daysOfWeek: [1, 3, 5],
      goalType: "boolean",
      offDays: "muted",
    };
    expect(intervalStatusOn(config, "2026-12-20", [])).toMatchObject({
      due: true,
      state: "due",
    });
    expect(intervalStatusOn(config, "2026-12-21", [])).toMatchObject({
      due: false,
      state: "upcoming",
      daysUntilDue: 2,
      nextDueDate: "2026-12-23",
      label: "Due in 2 days",
    });
    expect(intervalStatusOn(config, "2026-12-22", [])).toMatchObject({
      due: false,
      daysUntilDue: 1,
      label: "Due tomorrow",
    });
    expect(intervalStatusOn(config, "2026-12-23", [])).toMatchObject({
      due: true,
      state: "due",
    });
    expect(intervalStatusOn(config, "2026-12-18", [])).toMatchObject({
      due: false,
      state: "upcoming",
      nextDueDate: "2026-12-20",
    });
  });

  it("evaluates weekly weekday schedules", () => {
    const config: IntervalConfig = {
      mode: "weekly",
      intervalDays: 7,
      anchorDate: "2026-12-27",
      daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
      goalType: "counter",
      offDays: "hide",
    };
    expect(describeIntervalSchedule(config)).toBe("Mon, Wed, Fri");
    expect(intervalStatusOn(config, "2026-12-28", []).due).toBe(true); // Mon
    expect(intervalStatusOn(config, "2026-12-29", [])).toMatchObject({
      due: false,
      daysUntilDue: 1,
      label: "Due tomorrow",
    }); // Tue
    expect(intervalStatusOn(config, "2026-12-27", [])).toMatchObject({
      due: false,
      daysUntilDue: 1,
      label: "Due tomorrow",
    }); // Sun -> Mon
    expect(intervalStatusOn(config, "2026-12-26", [])).toMatchObject({
      due: false,
      daysUntilDue: 2,
      label: "Due Mon",
    }); // Sat -> Mon
  });

  it("evaluates rolling sliding window schedules without dropping the completion day", () => {
    const config: IntervalConfig = {
      mode: "rolling",
      intervalDays: 3,
      anchorDate: "2026-12-20",
      daysOfWeek: [1, 3, 5],
      goalType: "boolean",
      offDays: "muted",
    };
    // Completed on Dec 20: Dec 20 itself stays due (so score reflects 100%), Dec 21 & 22 are covered, Dec 23 is due again.
    expect(intervalStatusOn(config, "2026-12-20", ["2026-12-20"]).due).toBe(
      true,
    );
    expect(
      intervalStatusOn(config, "2026-12-21", ["2026-12-20"]),
    ).toMatchObject({
      due: false,
      state: "covered",
      coveredUntil: "2026-12-22",
      nextDueDate: "2026-12-23",
    });
    expect(
      intervalStatusOn(config, "2026-12-22", ["2026-12-20"]),
    ).toMatchObject({
      due: false,
      state: "covered",
      daysUntilDue: 1,
      nextDueDate: "2026-12-23",
    });
    expect(
      intervalStatusOn(config, "2026-12-23", ["2026-12-20"]),
    ).toMatchObject({
      due: true,
      state: "due",
    });
  });

  it("compares interval configs ignoring weekday order", () => {
    const a: IntervalConfig = {
      mode: "weekly",
      intervalDays: 3,
      anchorDate: "2026-12-27",
      daysOfWeek: [5, 1, 3],
      goalType: "boolean",
      offDays: "muted",
    };
    const b: IntervalConfig = {
      ...a,
      daysOfWeek: [1, 3, 5],
    };
    expect(intervalConfigEqual(a, b)).toBe(true);
    expect(intervalConfigEqual(a, { ...b, goalType: "counter" })).toBe(false);
  });
});
