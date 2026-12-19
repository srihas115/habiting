import { describe, expect, it } from "vitest";
import {
  effectiveHabitCount,
  evaluateCriterion,
  reconcileSnapshots,
  type ActivitySnapshot,
} from "./model";
const activity: ActivitySnapshot = {
  connectionId: "11111111-1111-4111-8111-111111111111",
  provider: "wakatime",
  metric: "coding.seconds",
  localDate: "2026-12-19",
  timeZone: "America/Chicago",
  value: 1800,
  observedAt: "2026-12-19T20:00:00.000Z",
  source: "daily-total",
};
describe("imported progress", () => {
  it("preserves partial credit and thresholds", () => {
    expect(
      evaluateCriterion(activity, {
        metric: "coding.seconds",
        threshold: 3600,
      }),
    ).toEqual({ state: "partial", fraction: 0.5 });
    expect(
      evaluateCriterion(
        { ...activity, value: 4000 },
        { metric: "coding.seconds", threshold: 3600 },
      ),
    ).toEqual({ state: "complete", fraction: 1 });
    expect(
      evaluateCriterion(null, { metric: "coding.seconds", threshold: 3600 }),
    ).toEqual({ state: "unknown", fraction: null });
  });
  it("replaces totals on retries rather than doubling progress", () => {
    expect(reconcileSnapshots([activity], [activity])).toEqual([activity]);
    const next = {
      ...activity,
      value: 3600,
      observedAt: "2026-12-19T20:30:00Z",
    };
    expect(reconcileSnapshots([activity], [next, activity])).toEqual([next]);
  });
  it("allows authoritative corrections and separates connections, dates, and zones", () => {
    const corrected = {
      ...activity,
      value: 900,
      observedAt: "2026-12-19T21:00:00Z",
    };
    expect(reconcileSnapshots([activity], [corrected])[0].value).toBe(900);
    expect(
      reconcileSnapshots(
        [activity],
        [
          { ...activity, timeZone: "UTC" },
          { ...activity, localDate: "2026-12-18" },
        ],
      ),
    ).toHaveLength(3);
  });
  it("orders ISO timestamps by instant, not string formatting", () => {
    const later = {
      ...activity,
      value: 2000,
      observedAt: "2026-12-19T20:00:00.100Z",
    };
    expect(
      reconcileSnapshots(
        [{ ...activity, observedAt: "2026-12-19T20:00:00Z" }],
        [later],
      ),
    ).toEqual([later]);
  });
  it("rejects conflicting versions, invalid data, and unrelated metrics", () => {
    expect(() =>
      reconcileSnapshots([activity], [{ ...activity, value: 10 }]),
    ).toThrow();
    expect(() =>
      reconcileSnapshots([], [{ ...activity, value: -1 }]),
    ).toThrow();
    expect(() =>
      evaluateCriterion(activity, { metric: "steps", threshold: 1 }),
    ).toThrow();
    expect(() =>
      evaluateCriterion(activity, { metric: "coding.seconds", threshold: 0 }),
    ).toThrow();
  });
  it("keeps manual progress usable when an import is missing, without double credit", () => {
    expect(effectiveHabitCount(7, null, 10)).toBe(7);
    expect(effectiveHabitCount(7, 0.5, 10)).toBe(7);
    expect(effectiveHabitCount(0, 0.5, 10)).toBe(5);
    expect(effectiveHabitCount(12, 1, 10)).toBe(10);
    expect(effectiveHabitCount(0, 29 / 50, 50)).toBe(29);
  });
});
