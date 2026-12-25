"use client";

import {
  IconCake,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { useState } from "react";
import { localDateAt } from "../../domain/dates";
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

function describeDay(
  day: CalendarDay,
  today: string,
  quits: boolean,
  isBirthday: boolean,
) {
  const prefix = isBirthday ? "Account birthday, " : "";
  const name = `${prefix}${day.date === today ? "Today, " : ""}${longDay(day.date)}`;
  const habits =
    day.score === null
      ? "no habits tracked"
      : `${day.score.toFixed(2)}%, ${day.completed} of ${day.total} complete`;
  if (!quits) return `${name}: ${habits}`;
  const quit = day.quitTotal
    ? `quits ${day.quitOnTrack} of ${day.quitTotal} on track`
    : "no quits tracked";
  return `${name}: ${habits}; ${quit}`;
}

function Arc({
  score,
  radius,
  className,
}: {
  score: number | null;
  radius: number;
  className: string;
}) {
  return score !== null && score > 0 ? (
    <circle
      className={className}
      cx="22"
      cy="22"
      r={radius}
      pathLength="100"
      // Rounded caps make even 1% visible as a dot.
      strokeDasharray={`${score} 100`}
      transform="rotate(-90 22 22)"
    />
  ) : null;
}

/** Outer green ring: habits score. Inner purple ring: quits on track. */
function Ring({
  day,
  quits,
  isBirthday,
}: {
  day: CalendarDay;
  quits: boolean;
  isBirthday: boolean;
}) {
  return (
    <svg className={styles.ring} viewBox="0 0 44 44" aria-hidden="true">
      <circle
        className={
          isBirthday
            ? styles.birthdayTrack
            : day.score === null
              ? styles.untracked
              : styles.track
        }
        cx="22"
        cy="22"
        r="19.5"
        pathLength="100"
      />
      <Arc score={day.score} radius={19.5} className={styles.value} />
      {quits && (
        <>
          <circle
            className={
              day.quitScore === null ? styles.untrackedInner : styles.trackInner
            }
            cx="22"
            cy="22"
            r="14.5"
          />
          <Arc
            score={day.quitScore}
            radius={14.5}
            className={styles.quitValue}
          />
        </>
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
  const startDate = since ? localDateAt(new Date(since), data.timeZone) : null;
  const [month, setMonth] = useState(current);
  const shown = month > current ? current : month < earliest ? earliest : month;
  const days = monthDays(data, shown, today);
  const byDate = new Map(days.map((day) => [day.date, day]));
  const summary = monthSummary(days);
  const quits = (data.quits ?? []).some((quit) => !quit.hidden);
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
                const beforeAccount = startDate !== null && date < startDate;
                const isBirthday = startDate !== null && date === startDate;
                return (
                  <td key={date}>
                    {day.future || beforeAccount ? (
                      <span className={styles.future}>{number}</span>
                    ) : (
                      <button
                        className={`${styles.day} ${isBirthday ? styles.birthday : ""}`}
                        aria-label={describeDay(day, today, quits, isBirthday)}
                        aria-current={date === today ? "date" : undefined}
                        onClick={() => onOpenDay(date)}
                      >
                        <Ring day={day} quits={quits} isBirthday={isBirthday} />
                        {isBirthday && (
                          <span
                            className={styles.birthdayBadge}
                            aria-hidden="true"
                          >
                            <IconCake size={11} stroke={2} />
                          </span>
                        )}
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
          {quits ? "Habits" : "Progress"}
        </li>
        {quits && (
          <li>
            <span className={styles.swatchQuit} aria-hidden="true" />
            Quits on track
          </li>
        )}
        <li>
          <span className={styles.swatchTrack} aria-hidden="true" />
          Still to do
        </li>
        <li>
          <span className={styles.swatchUntracked} aria-hidden="true" />
          {quits ? "Not tracked" : "No habits"}
        </li>
      </ul>
      <dl className={`${styles.summary} ${quits ? styles.summaryWide : ""}`}>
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
        {quits && (
          <div>
            <dt>Quits on track</dt>
            <dd>
              {summary.quitAverage === null
                ? "—"
                : `${summary.quitAverage.toFixed(2)}%`}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
