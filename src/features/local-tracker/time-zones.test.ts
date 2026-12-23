import { describe, expect, it } from "vitest";
import { zoneGroups, zoneOffset } from "./time-zones";

const winter = new Date("2026-01-15T12:00:00Z");
const summer = new Date("2026-07-15T12:00:00Z");
const all = (groups: ReturnType<typeof zoneGroups>) =>
  groups.flatMap((group) => group.options);

describe("timezone dropdown options", () => {
  it("lists every supported zone once, grouped by region with UTC first", () => {
    const groups = zoneGroups([], winter);
    const values = all(groups).map((option) => option.value);
    expect(new Set(values).size).toBe(values.length);
    for (const zone of Intl.supportedValuesOf("timeZone"))
      expect(values).toContain(zone);
    expect(groups[0]).toEqual({
      region: "Universal",
      options: [{ value: "UTC", label: "Coordinated Universal Time (UTC)" }],
    });
    const regions = groups.map((group) => group.region);
    expect(regions).toContain("America");
    expect(regions).toContain("Europe");
    expect(regions).toContain("Asia");
    expect(regions.slice(1)).toEqual(
      [...regions.slice(1)].sort((a, b) =>
        a === "Other" ? 1 : b === "Other" ? -1 : a.localeCompare(b),
      ),
    );
  });

  it("labels places readably with their current offset, including DST", () => {
    const label = (at: Date, zone: string) =>
      // Pass the zone as kept: ICU builds differ in which alias they list.
      all(zoneGroups([zone], at)).find((option) => option.value === zone)
        ?.label;
    expect(label(winter, "America/Chicago")).toBe("Chicago (GMT-6)");
    expect(label(summer, "America/Chicago")).toBe("Chicago (GMT-5)");
    expect(label(winter, "Asia/Kolkata")).toBe("Kolkata (GMT+5:30)");
    expect(label(winter, "America/Argentina/Buenos_Aires")).toBe(
      "Argentina / Buenos Aires (GMT-3)",
    );
    expect(zoneOffset("UTC", winter)).toMatch(/^GMT(\+0)?$/);
  });

  it("keeps an existing saved zone even if the browser does not list it", () => {
    expect(Intl.supportedValuesOf("timeZone")).not.toContain("US/Central");
    const kept = all(zoneGroups(["US/Central"], winter)).find(
      (option) => option.value === "US/Central",
    );
    expect(kept?.label).toBe("Central (GMT-6)");
    // Invalid values are never added as options.
    expect(
      all(zoneGroups(["Mars/Olympus", ""], winter)).map((o) => o.value),
    ).not.toContain("Mars/Olympus");
  });
});
