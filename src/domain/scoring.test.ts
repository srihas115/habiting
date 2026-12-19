import { describe, expect, it } from "vitest";
import { dailyProgress, progressFraction, type HabitProgress } from "./scoring";
const counter = (count: number, target: number): HabitProgress => ({
  type: "counter",
  count,
  target,
});
const boolean = (count: number): HabitProgress => ({
  type: "boolean",
  count,
  target: 1,
});
describe("proportional daily scoring", () => {
  it("has no score without eligible habits", () =>
    expect(dailyProgress([])).toEqual({ score: null, completed: 0, total: 0 }));
  it("scores booleans separately from completed goal counts", () => {
    expect(dailyProgress([boolean(1), boolean(0)])).toEqual({
      score: 50,
      completed: 1,
      total: 2,
    });
  });
  it("preserves credit for each increment in the four-habit example", () => {
    const before = dailyProgress([
      counter(2, 3),
      counter(9, 10),
      boolean(1),
      boolean(0),
    ]);
    const after = dailyProgress([
      counter(2, 3),
      counter(10, 10),
      boolean(1),
      boolean(0),
    ]);
    expect(before.score).toBeCloseTo(64.1666666667, 9);
    expect(after.score).toBeCloseTo(66.6666666667, 9);
    expect(after.score! - before.score!).toBeCloseTo(2.5, 10);
    expect(before.completed).toBe(1);
    expect(after.completed).toBe(2);
    expect(before.score!.toFixed(2)).toBe("64.17");
  });
  it("clamps overshoots and retains a precise third", () => {
    expect(progressFraction(counter(-1, 3))).toBe(0);
    expect(progressFraction(counter(4, 3))).toBe(1);
    expect(progressFraction(counter(1, 3))).toBe(1 / 3);
    expect(dailyProgress([boolean(1), counter(3, 3)]).score).toBe(100);
  });
  it.each([0, -1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid target %s",
    (target) =>
      expect(() => progressFraction(counter(0, target))).toThrow(RangeError),
  );
  it.each([NaN, Infinity, 0.5, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid count %s",
    (count) =>
      expect(() => progressFraction(counter(count, 10))).toThrow(RangeError),
  );
  it("does not reinterpret yesterday after a target edit", () => {
    const yesterday = counter(8, 10);
    const today = counter(8, 20);
    expect(dailyProgress([yesterday]).score).toBe(80);
    expect(dailyProgress([today]).score).toBe(40);
    expect(yesterday.target).toBe(10);
  });
  it("is order independent, monotone, bounded, and gives equal habit weight", () => {
    for (const target of [1, 3, 10, 30, 100]) {
      for (let count = 0; count < target; count++) {
        const habits = [counter(count, target), boolean(1)];
        const before = dailyProgress(habits).score!;
        const after = dailyProgress([
          counter(count + 1, target),
          boolean(1),
        ]).score!;
        expect(after - before).toBeCloseTo(100 / (2 * target), 10);
        expect(after).toBeGreaterThan(before);
        expect(after).toBeLessThanOrEqual(100);
        expect(dailyProgress([...habits].reverse()).score).toBe(before);
      }
    }
  });
  it("does not accumulate rounding error through repeated corrections", () => {
    let count = 1;
    const initial = dailyProgress([counter(count, 3)]).score;
    for (let i = 0; i < 1000; i++) {
      count++;
      dailyProgress([counter(count, 3)]);
      count--;
    }
    expect(dailyProgress([counter(count, 3)]).score).toBe(initial);
  });
});
