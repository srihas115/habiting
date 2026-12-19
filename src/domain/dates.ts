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
