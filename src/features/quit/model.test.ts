import { describe, expect, it } from "vitest";
import { instantAt } from "../../domain/dates";
import {
  bestDays,
  currentDays,
  earnedMilestones,
  nextMilestone,
  quitDayState,
  quitDaySummary,
  quitIsConsistent,
  quitTotals,
  type Quit,
} from "./model";

const ev = (date: string, time = "12:00") => ({
  at: instantAt(date, time, "America/Chicago").toISOString(),
  date,
});
function quit(over: Partial<Quit> = {}): Quit {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Scrolling",
    mode: "automatic",
    createdAt: ev("2026-12-01").at,
    start: ev("2026-12-01"),
    resets: [],
    checkins: [],
    deleted: [],
    ...over,
  };
}

describe("local wall-clock instants", () => {
  it("converts a local time in a zone to UTC, across DST", () => {
    expect(
      instantAt("2026-12-21", "18:00", "America/Chicago").toISOString(),
    ).toBe("2026-12-22T00:00:00.000Z");
    expect(
      instantAt("2026-07-01", "18:00", "America/Chicago").toISOString(),
    ).toBe("2026-07-01T23:00:00.000Z");
    // 02:30 does not exist on 8 March 2026 in Chicago; it resolves after the jump.
    const skipped = instantAt("2026-03-08", "02:30", "America/Chicago");
    expect(skipped.toISOString()).toBe("2026-03-08T08:30:00.000Z");
    // 01:30 happens twice on 1 November 2026; the earlier (CDT) one is used.
    expect(
      instantAt("2026-11-01", "01:30", "America/Chicago").toISOString(),
    ).toBe("2026-11-01T06:30:00.000Z");
  });
});

describe("automatic quits", () => {
  it("counts completed local days since the run started; today's start is 0", () => {
    expect(currentDays(quit({ start: ev("2026-12-23") }), "2026-12-23")).toBe(
      0,
    );
    expect(currentDays(quit(), "2026-12-15")).toBe(14);
    // A DST change inside the run does not change the day count.
    const spring = quit({ start: ev("2026-03-01") });
    expect(currentDays(spring, "2026-03-15")).toBe(14);
  });
  it("starts a new run at a slip but keeps the best and earned milestones", () => {
    const q = quit({ resets: [ev("2026-12-15", "21:00")] });
    expect(quitDayState(q, "2026-12-15", "2026-12-20")).toBe("reset");
    expect(quitDayState(q, "2026-12-16", "2026-12-20")).toBe("presumed");
    expect(currentDays(q, "2026-12-20")).toBe(5);
    expect(bestDays(q, "2026-12-20")).toBe(14);
    expect(earnedMilestones(bestDays(q, "2026-12-20"))).toEqual([1, 3, 7, 14]);
    expect(nextMilestone(5)).toBe(7);
    expect(nextMilestone(365)).toBeNull();
    // Two slips on one day are one slip day.
    const twice = quit({
      resets: [ev("2026-12-15", "09:00"), ev("2026-12-15", "21:00")],
    });
    expect(quitTotals(twice, "2026-12-20")).toEqual({
      successful: 18,
      slips: 1,
    });
  });
});

describe("daily check-in quits", () => {
  const base = quit({
    mode: "checkin",
    checkins: [
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-05",
      "2026-12-06",
    ],
  });
  it("keeps yesterday's streak while today is pending, and a missed day is not a slip", () => {
    expect(quitDayState(base, "2026-12-07", "2026-12-07")).toBe("pending");
    expect(currentDays(base, "2026-12-07")).toBe(2);
    expect(quitDayState(base, "2026-12-04", "2026-12-07")).toBe("missed");
    expect(bestDays(base, "2026-12-07")).toBe(3);
    expect(currentDays(base, "2026-12-08")).toBe(0);
    expect(quitTotals(base, "2026-12-07")).toEqual({ successful: 5, slips: 0 });
  });
  it("a slip today ends the current streak even after today's check-in", () => {
    const q = {
      ...base,
      checkins: [...base.checkins, "2026-12-07"],
      resets: [ev("2026-12-07", "22:00")],
    };
    expect(quitDayState(q, "2026-12-07", "2026-12-07")).toBe("reset");
    expect(currentDays(q, "2026-12-07")).toBe(0);
    expect(bestDays(q, "2026-12-07")).toBe(3);
  });
});

describe("calendar summary and consistency", () => {
  it("leaves out untracked and pending quits, and counts missed days as not on track", () => {
    const auto = quit();
    const daily = quit({
      id: "00000000-0000-4000-8000-000000000002",
      mode: "checkin",
      checkins: ["2026-12-05"],
    });
    expect(quitDaySummary([auto, daily], "2026-12-05", "2026-12-07")).toEqual({
      score: 100,
      onTrack: 2,
      total: 2,
    });
    expect(
      quitDaySummary([auto, daily], "2026-12-06", "2026-12-07").score,
    ).toBe(50);
    expect(
      quitDaySummary([auto, daily], "2026-12-07", "2026-12-07").total,
    ).toBe(1);
    expect(quitDaySummary([auto], "2026-11-30", "2026-12-07").score).toBeNull();
    const paused = quit({
      deleted: [{ from: "2026-12-03", until: "2026-12-05" }],
    });
    expect(quitDayState(paused, "2026-12-04", "2026-12-07")).toBe("untracked");
    expect(quitDayState(paused, "2026-12-05", "2026-12-07")).toBe("presumed");
  });
  it("rejects out-of-order history", () => {
    expect(quitIsConsistent(quit())).toBe(true);
    expect(quitIsConsistent(quit({ resets: [ev("2026-11-20")] }))).toBe(false);
    expect(
      quitIsConsistent(
        quit({ mode: "checkin", checkins: ["2026-12-03", "2026-12-02"] }),
      ),
    ).toBe(false);
    expect(quitIsConsistent(quit({ checkins: ["2026-12-03"] }))).toBe(false);
    expect(
      quitIsConsistent(
        quit({
          deleted: [
            { from: "2026-12-03", until: null },
            { from: "2026-12-05", until: null },
          ],
        }),
      ),
    ).toBe(false);
  });
});
