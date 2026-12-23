/** Date labels are immutable calendar keys, independent of the machine's timezone. */
export function localDateAt(instant: Date, timeZone: string): string {
  if (!Number.isFinite(instant.getTime()))
    throw new RangeError("Invalid instant");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Calendar-label arithmetic, never elapsed-time arithmetic across DST. */
export function nextLocalDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    throw new RangeError("Invalid calendar date");
  const value = new Date(`${date}T00:00:00.000Z`);
  if (
    !Number.isFinite(value.getTime()) ||
    value.toISOString().slice(0, 10) !== date
  )
    throw new RangeError("Invalid calendar date");
  value.setUTCDate(value.getUTCDate() + 1);
  const next = value.toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(next))
    throw new RangeError("Date out of range");
  return next;
}

/**
 * The UTC instant of a wall-clock time ("HH:MM") on a local date in a zone.
 * An ambiguous time (DST fall-back) resolves to the earlier instant; a time
 * skipped by a DST jump moves forward by the gap (02:30 becomes 03:30).
 */
export function instantAt(date: string, time: string, timeZone: string): Date {
  nextLocalDate(date);
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match || Number(match[1]) > 23 || Number(match[2]) > 59)
    throw new RangeError("Invalid time");
  const [year, month, day] = date.split("-").map(Number);
  const wall = Date.UTC(
    year,
    month - 1,
    day,
    Number(match[1]),
    Number(match[2]),
  );
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  /** Zone offset (local minus UTC) in effect at an instant. */
  const offset = (instant: number) => {
    const parts = format.formatToParts(new Date(instant));
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((item) => item.type === type)!.value);
    return (
      Date.UTC(
        part("year"),
        part("month") - 1,
        part("day"),
        part("hour"),
        part("minute"),
        part("second"),
      ) - instant
    );
  };
  const before = wall - offset(wall - 86_400_000);
  const after = wall - offset(wall + 86_400_000);
  const valid = [before, after]
    .filter((instant) => instant + offset(instant) === wall)
    .sort((a, b) => a - b);
  return new Date(valid[0] ?? before);
}

/** Whole calendar days from one local date to another (labels, not hours). */
export function daysBetween(from: string, to: string): number {
  nextLocalDate(from);
  nextLocalDate(to);
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
      86_400_000,
  );
}
