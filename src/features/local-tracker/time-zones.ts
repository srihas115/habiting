import { timeZoneSchema } from "./model";

export type ZoneOption = { value: string; label: string };
export type ZoneGroup = { region: string; options: ZoneOption[] };

/** Current UTC offset label, e.g. "GMT-6" or "GMT+5:30" ("GMT" for UTC). */
export function zoneOffset(zone: string, at: Date) {
  return (
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      timeZoneName: "shortOffset",
    })
      .formatToParts(at)
      .find((part) => part.type === "timeZoneName")?.value ?? ""
  );
}

/** "America/Argentina/Buenos_Aires" → "Argentina / Buenos Aires". */
function placeName(zone: string) {
  const parts = zone.split("/");
  return (parts.length > 1 ? parts.slice(1) : parts)
    .join(" / ")
    .replaceAll("_", " ");
}

/**
 * Every supported IANA zone, grouped by region and sorted by place name, for a
 * native <select>. Zones in `keep` (an existing saved selection or the
 * device's zone) are always included, even if this browser does not list them.
 */
export function zoneGroups(keep: readonly string[], at = new Date()) {
  const zones = new Set(["UTC", ...Intl.supportedValuesOf("timeZone")]);
  for (const zone of keep)
    if (zone && timeZoneSchema.safeParse(zone).success) zones.add(zone);
  const groups = new Map<string, ZoneOption[]>();
  for (const zone of zones) {
    const region =
      zone === "UTC"
        ? "Universal"
        : zone.includes("/")
          ? zone.split("/")[0]
          : "Other";
    const offset = zoneOffset(zone, at);
    const option = {
      value: zone,
      label:
        zone === "UTC"
          ? "Coordinated Universal Time (UTC)"
          : `${placeName(zone)}${offset ? ` (${offset})` : ""}`,
    };
    groups.set(region, [...(groups.get(region) ?? []), option]);
  }
  const order = (region: string) =>
    region === "Universal" ? "0" : region === "Other" ? "2" : `1${region}`;
  return [...groups.entries()]
    .sort(([a], [b]) => order(a).localeCompare(order(b)))
    .map(([region, options]) => ({
      region,
      options: options.sort((a, b) => a.label.localeCompare(b.label)),
    }));
}
