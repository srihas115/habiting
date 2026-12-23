/**
 * Elapsed time for the "tracking for" stopwatch: whole calendar months (as
 * years and months), then days, hours, minutes and seconds of real elapsed
 * time. This is a duration between two instants, not local-day arithmetic.
 */
export type Elapsed = {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function addMonths(start: Date, count: number) {
  const date = new Date(start);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count);
  const last = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(day, last));
  return date;
}

export function elapsedBetween(from: Date, to: Date): Elapsed {
  if (to <= from)
    return { years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };
  let months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (to.getUTCMonth() - from.getUTCMonth());
  while (months > 0 && addMonths(from, months) > to) months -= 1;
  let rest = Math.floor(
    (to.getTime() - addMonths(from, months).getTime()) / 1000,
  );
  const days = Math.floor(rest / 86_400);
  rest -= days * 86_400;
  const hours = Math.floor(rest / 3600);
  rest -= hours * 3600;
  const minutes = Math.floor(rest / 60);
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days,
    hours,
    minutes,
    seconds: rest - minutes * 60,
  };
}

/** "1y 2mo 3d 4h 5m 6s", starting at the largest non-zero unit. */
export function formatElapsed(value: Elapsed) {
  const parts: [number, string][] = [
    [value.years, "y"],
    [value.months, "mo"],
    [value.days, "d"],
    [value.hours, "h"],
    [value.minutes, "m"],
    [value.seconds, "s"],
  ];
  const first = parts.findIndex(([amount]) => amount > 0);
  return parts
    .slice(first === -1 ? parts.length - 1 : first)
    .map(([amount, unit]) => `${amount}${unit}`)
    .join(" ");
}
