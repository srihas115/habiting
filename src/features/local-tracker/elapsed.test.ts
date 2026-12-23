import { describe, expect, it } from "vitest";
import { elapsedBetween, formatElapsed } from "./elapsed";
import { emptyTracker, trackingSince } from "./model";

const at = (value: string) => new Date(value);

describe("tracking stopwatch", () => {
  it("counts calendar months, then days, hours, minutes and seconds", () => {
    expect(
      formatElapsed(
        elapsedBetween(at("2026-10-26T05:00:00Z"), at("2026-12-22T23:41:39Z")),
      ),
    ).toBe("1mo 26d 18h 41m 39s");
    expect(
      formatElapsed(
        elapsedBetween(at("2025-12-22T00:00:00Z"), at("2026-12-22T00:00:05Z")),
      ),
    ).toBe("1y 0mo 0d 0h 0m 5s");
  });

  it("starts at the largest unit and never goes negative", () => {
    expect(
      formatElapsed(
        elapsedBetween(at("2026-12-22T00:00:00Z"), at("2026-12-22T00:01:02Z")),
      ),
    ).toBe("1m 2s");
    expect(
      formatElapsed(
        elapsedBetween(at("2026-12-22T00:00:10Z"), at("2026-12-22T00:00:00Z")),
      ),
    ).toBe("0s");
  });

  it("handles month ends and leap days without skipping or doubling", () => {
    // Jan 31 + 1 month is Feb 28/29, so Mar 1 is one month and a day or two later.
    expect(
      elapsedBetween(at("2027-01-31T00:00:00Z"), at("2027-03-01T00:00:00Z")),
    ).toMatchObject({ months: 1, days: 1 });
    expect(
      elapsedBetween(at("2028-02-29T00:00:00Z"), at("2029-02-28T00:00:00Z")),
    ).toMatchObject({ years: 1, months: 0, days: 0 });
  });

  it("uses the tracker's setup time, falling back to its first habit", () => {
    expect(trackingSince(emptyTracker("UTC", at("2026-12-21T10:00:00Z")))).toBe(
      "2026-12-21T10:00:00.000Z",
    );
    const old = emptyTracker("UTC");
    expect(trackingSince(old)).toBeNull();
  });
});
