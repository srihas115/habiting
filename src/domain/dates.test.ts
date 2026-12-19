import { describe, expect, it } from "vitest";
import { localDateAt, nextLocalDate } from "./dates";
describe("explicit local dates", () => {
  it("uses the chosen zone rather than machine time", () => {
    const instant = new Date("2026-12-20T01:00:00Z");
    expect(localDateAt(instant, "America/Chicago")).toBe("2026-12-19");
    expect(localDateAt(instant, "Asia/Kolkata")).toBe("2026-12-20");
  });
  it("switches date at local midnight", () => {
    expect(
      localDateAt(new Date("2026-12-20T05:59:59Z"), "America/Chicago"),
    ).toBe("2026-12-19");
    expect(
      localDateAt(new Date("2026-12-20T06:00:00Z"), "America/Chicago"),
    ).toBe("2026-12-20");
  });
  it("handles both DST transitions without inventing dates", () => {
    for (const instant of ["2026-03-08T07:59:59Z", "2026-03-08T08:00:00Z"])
      expect(localDateAt(new Date(instant), "America/Chicago")).toBe(
        "2026-03-08",
      );
    for (const instant of ["2026-11-01T06:59:59Z", "2026-11-01T07:00:00Z"])
      expect(localDateAt(new Date(instant), "America/Chicago")).toBe(
        "2026-11-01",
      );
  });
  it("handles leap dates, month/year boundaries and short/long days", () => {
    expect(nextLocalDate("2028-02-28")).toBe("2028-02-29");
    expect(nextLocalDate("2028-02-29")).toBe("2028-03-01");
    expect(nextLocalDate("2026-12-31")).toBe("2027-01-01");
    expect(nextLocalDate("2026-03-08")).toBe("2026-03-09");
    expect(nextLocalDate("2026-11-01")).toBe("2026-11-02");
  });
  it.each(["2026-02-29", "2026-04-31", "2026-1-1", "bad", "9999-12-31"])(
    "rejects invalid/out-of-range date %s",
    (date) => expect(() => nextLocalDate(date)).toThrow(),
  );
  it("rejects invalid instants and zones", () => {
    expect(() => localDateAt(new Date("bad"), "UTC")).toThrow();
    expect(() => localDateAt(new Date(), "invalid-zone")).toThrow();
  });
});
