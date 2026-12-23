"use client";

import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useState } from "react";
import type { TrackerData } from "../local-tracker/model";
import {
  firstMonth,
  monthDays,
  monthOf,
  monthSummary,
  monthWeeks,
  shiftMonth,
  type CalendarDay,
} from "./calendar";
import styles from "./month-rings.module.css";

const weekdays = [
  ["S", "Sunday"],
  ["M", "Monday"],
  ["T", "Tuesday"],
  ["W", "Wednesday"],
  ["T", "Thursday"],
  ["F", "Friday"],
  ["S", "Saturday"],
] as const;
const monthName = (month: string) =>
  new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T12:00:00Z`));
const longDay = (date: string) =>
  new Intl.DateTimeFormat("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));

function describeDay(day: CalendarDay, today: string) {
  const name = `${day.date === today ? "Today, " : ""}${longDay(day.date)}`;
  if (day.score === null) return `${name}: no habits tracked`;
  return `${name}: ${day.score.toFixed(2)}%, ${day.completed} of ${day.total} complete`;
}

function Ring({ day }: { day: CalendarDay }) {
  const kind =
    day.score === null ? "untracked" : day.score === 100 ? "full" : "partial";
  return (
    <svg className={styles.ring} viewBox="0 0 44 44" aria-hidden="true">
      <circle
        className={kind === "untracked" ? styles.untracked : styles.track}
        cx="22"
        cy="22"
        r="19"
        pathLength="100"
      />
      {day.score !== null && day.score > 0 && (
        <circle
          className={styles.value}
          cx="22"
          cy="22"
          r="19"
          pathLength="100"
          // Rounded caps make even 1% visible as a dot.
          strokeDasharray={`${day.score} 100`}
          transform="rotate(-90 22 22)"
        />
      )}
    </svg>
  );
}

/** A month of daily score rings. Each ring's arc is that day's score. */
export function MonthRings({
  data,
  today,
  since,
  onOpenDay,
}: {
  data: TrackerData;
  today: string;
  /** Local date tracking started, if known. */
  since: string | null;
  onOpenDay: (date: string) => void;
}) {
  const current = monthOf(today);
  const earliest = firstMonth(data, since, today);
  const [month, setMonth] = useState(current);
  const shown = month > current ? current : month < earliest ? earliest : month;
  const days = monthDays(data, shown, today);
  const byDate = new Map(days.map((day) => [day.date, day]));
  const summary = monthSummary(days);
  const title = monthName(shown);
  return (
    <section className={styles.calendar} aria-labelledby="month-title">
      <div className={styles.head}>
        <button
          className={styles.step}
          aria-label="Previous month"
          disabled={shown <= earliest}
          onClick={() => setMonth(shiftMonth(shown, -1))}
        >
          <IconChevronLeft size={18} aria-hidden="true" />
        </button>
        <h2 id="month-title" aria-live="polite">
          {title}
        </h2>
        <button
          className={styles.step}
          aria-label="Next month"
          disabled={shown >= current}
          onClick={() => setMonth(shiftMonth(shown, 1))}
        >
          <IconChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      <table className={styles.grid}>
        <caption className="sr-only">Daily scores for {title}</caption>
        <thead>
          <tr>
            {weekdays.map(([short, full], index) => (
              <th key={index} scope="col" abbr={full}>
                {short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(shown).map((week, row) => (
            <tr key={row}>
              {week.map((date, column) => {
                const day = date ? byDate.get(date) : undefined;
                if (!date || !day) return <td key={column} />;
                const number = String(Number(date.slice(8)));
                return (
                  <td key={date}>
                    {day.future ? (
                      <span className={styles.future} aria-hidden="true">
                        {number}
                      </span>
                    ) : (
                      <button
                        className={styles.day}
                        aria-label={describeDay(day, today)}
                        aria-current={date === today ? "date" : undefined}
                        onClick={() => onOpenDay(date)}
                      >
                        <Ring day={day} />
                        <span className={styles.number}>{number}</span>
                      </button>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className={styles.legend} aria-label="Legend">
        <li>
          <span className={styles.swatchValue} aria-hidden="true" />
          Progress
        </li>
        <li>
          <span className={styles.swatchTrack} aria-hidden="true" />
          Still to do
        </li>
        <li>
          <span className={styles.swatchUntracked} aria-hidden="true" />
          No habits
        </li>
      </ul>
      <dl className={styles.summary}>
        <div>
          <dt>Average</dt>
          <dd>
            {summary.average === null ? "—" : `${summary.average.toFixed(2)}%`}
          </dd>
        </div>
        <div>
          <dt>Full days</dt>
          <dd>{summary.perfect}</dd>
        </div>
        <div>
          <dt>Days tracked</dt>
          <dd>{summary.tracked}</dd>
        </div>
      </dl>
    </section>
  );
}
