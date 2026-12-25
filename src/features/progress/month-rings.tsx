"use client";

import {
  IconCake,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { useState } from "react";
import { localDateAt } from "../../domain/dates";
import { ConfirmDialog } from "../local-tracker/confirm-dialog";
import { dayView, type TrackerData } from "../local-tracker/model";
import { quitDayState } from "../quit/model";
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

const isLeapYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** Returns 0 for account creation day, 1+ for each yearly anniversary, or null. */
export function accountBirthdayYear(
  date: string,
  startDate: string | null,
): number | null {
  if (!startDate || date < startDate) return null;
  if (date === startDate) return 0;
  const years = Number(date.slice(0, 4)) - Number(startDate.slice(0, 4));
  if (years < 1) return null;
  const startMonthDay = startDate.slice(5);
  const dateMonthDay = date.slice(5);
  if (dateMonthDay === startMonthDay) return years;
  if (
    startMonthDay === "02-29" &&
    !isLeapYear(Number(date.slice(0, 4))) &&
    dateMonthDay === "02-28"
  ) {
    return years;
  }
  return null;
}

function describeDay(
  day: CalendarDay,
  today: string,
  quits: boolean,
  birthdayYear: number | null,
) {
  const prefix =
    birthdayYear === 0
      ? "Account birthday, "
      : birthdayYear && birthdayYear >= 1
        ? `Happy ${birthdayYear}-year account birthday! `
        : "";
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
  onOpenQuits,
}: {
  data: TrackerData;
  today: string;
  /** Local date tracking started, if known. */
  since: string | null;
  onOpenDay: (date: string) => void;
  onOpenQuits?: () => void;
}) {
  const current = monthOf(today);
  const earliest = firstMonth(data, since, today);
  const startDate = since
    ? since.includes("T")
      ? localDateAt(new Date(since), data.timeZone)
      : since
    : null;
  const [month, setMonth] = useState(current);
  const [previewDate, setPreviewDate] = useState<string | null>(null);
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
                const birthdayYear = accountBirthdayYear(date, startDate);
                const isBirthday = birthdayYear !== null;
                return (
                  <td key={date}>
                    {day.future || beforeAccount ? (
                      <span className={styles.future}>{number}</span>
                    ) : (
                      <button
                        className={`${styles.day} ${isBirthday ? styles.birthday : ""}`}
                        aria-label={describeDay(
                          day,
                          today,
                          quits,
                          birthdayYear,
                        )}
                        aria-current={date === today ? "date" : undefined}
                        onClick={() => setPreviewDate(date)}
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
      {(() => {
        if (!previewDate) return null;
        const view = dayView(data, previewDate);
        const visibleQuits = (data.quits ?? []).filter((q) => !q.hidden);
        const quitStates = visibleQuits
          .map((quit) => ({
            quit,
            state: quitDayState(quit, previewDate, today),
          }))
          .filter(({ state }) => state !== "untracked");
        const completedHabits = view.rows.filter((row) => row.fraction === 1);
        const incompleteHabits = view.rows.filter((row) => row.fraction < 1);
        const onTrackQuits = quitStates.filter(
          ({ state }) => state === "confirmed" || state === "presumed",
        );
        const relapsedQuits = quitStates.filter(
          ({ state }) => state === "reset",
        );
        const missedQuits = quitStates.filter(
          ({ state }) => state === "missed",
        );
        const wentWellCount = completedHabits.length + onTrackQuits.length;
        const didntGoWellCount =
          incompleteHabits.length + relapsedQuits.length + missedQuits.length;
        const previewBirthday = accountBirthdayYear(previewDate, startDate);
        return (
          <ConfirmDialog
            open={true}
            title={longDay(previewDate)}
            onClose={() => setPreviewDate(null)}
            actions={
              <>
                <button
                  type="button"
                  className={styles.step}
                  style={{ width: "auto", padding: "0 16px" }}
                  onClick={() => setPreviewDate(null)}
                >
                  Close
                </button>
                {view.rows.length > 0 && (
                  <button
                    type="button"
                    className={styles.step}
                    style={{
                      width: "auto",
                      padding: "0 16px",
                      background: "var(--primary)",
                      color: "var(--on-primary)",
                      borderColor: "var(--primary)",
                    }}
                    onClick={() => {
                      const target = previewDate;
                      setPreviewDate(null);
                      onOpenDay(target);
                    }}
                  >
                    Open habits
                  </button>
                )}
                {relapsedQuits.length > 0 && onOpenQuits && (
                  <button
                    type="button"
                    className={styles.step}
                    style={{ width: "auto", padding: "0 16px" }}
                    onClick={() => {
                      setPreviewDate(null);
                      onOpenQuits();
                    }}
                  >
                    View relapsed quits
                  </button>
                )}
              </>
            }
          >
            {previewBirthday !== null && (
              <p
                style={{
                  marginBottom: 12,
                  padding: "8px 12px",
                  borderRadius: 8,
                  background: "color-mix(in srgb, #ec4899 14%, transparent)",
                  color: "var(--foreground)",
                  fontWeight: 500,
                }}
              >
                {previewBirthday === 0
                  ? "Account birthday — the day you started!"
                  : `Happy ${previewBirthday}-year account birthday!`}
              </p>
            )}
            {wentWellCount === 0 && didntGoWellCount === 0 ? (
              <p>Nothing was tracked on this day.</p>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                {wentWellCount > 0 && (
                  <div>
                    <strong style={{ display: "block", marginBottom: 8 }}>
                      What went well
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: 16 }}>
                      {completedHabits.map(({ habit, count, settings }) => (
                        <li key={habit.id}>
                          {habit.name}
                          {settings.trackingType === "counter"
                            ? ` (${count}/${settings.target}${settings.unit ? ` ${settings.unit}` : ""})`
                            : ""}
                        </li>
                      ))}
                      {onTrackQuits.map(({ quit }) => (
                        <li key={quit.id}>{quit.name} — on track</li>
                      ))}
                    </ul>
                  </div>
                )}
                {didntGoWellCount > 0 && (
                  <div>
                    <strong style={{ display: "block", marginBottom: 8 }}>
                      What didn’t go well
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: 16 }}>
                      {incompleteHabits.map(({ habit, count, settings }) => (
                        <li key={habit.id}>
                          {habit.name} ({count}/{settings.target}
                          {settings.unit ? ` ${settings.unit}` : ""})
                        </li>
                      ))}
                      {relapsedQuits.map(({ quit }) => (
                        <li key={quit.id}>{quit.name} — relapsed</li>
                      ))}
                      {missedQuits.map(({ quit }) => (
                        <li key={quit.id}>{quit.name} — missed check-in</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </ConfirmDialog>
        );
      })()}
      {(() => {
        if (!previewDate) return null;
        const view = dayView(data, previewDate);
        const visibleQuits = (data.quits ?? []).filter((q) => !q.hidden);
        const quitStates = visibleQuits
          .map((quit) => ({
            quit,
            state: quitDayState(quit, previewDate, today),
          }))
          .filter(({ state }) => state !== "untracked");
        const completedHabits = view.rows.filter((row) => row.fraction === 1);
        const incompleteHabits = view.rows.filter((row) => row.fraction < 1);
        const onTrackQuits = quitStates.filter(
          ({ state }) => state === "confirmed" || state === "presumed",
        );
        const relapsedQuits = quitStates.filter(
          ({ state }) => state === "reset",
        );
        const missedQuits = quitStates.filter(
          ({ state }) => state === "missed",
        );
        const wentWellCount = completedHabits.length + onTrackQuits.length;
        const didntGoWellCount =
          incompleteHabits.length + relapsedQuits.length + missedQuits.length;
        return (
          <ConfirmDialog
            open={true}
            title={longDay(previewDate)}
            onClose={() => setPreviewDate(null)}
            actions={
              <>
                <button
                  type="button"
                  className={styles.step}
                  style={{ width: "auto", padding: "0 16px" }}
                  onClick={() => setPreviewDate(null)}
                >
                  Close
                </button>
                {view.rows.length > 0 && (
                  <button
                    type="button"
                    className={styles.step}
                    style={{
                      width: "auto",
                      padding: "0 16px",
                      background: "var(--primary)",
                      color: "var(--on-primary)",
                      borderColor: "var(--primary)",
                    }}
                    onClick={() => {
                      const target = previewDate;
                      setPreviewDate(null);
                      onOpenDay(target);
                    }}
                  >
                    Open habits
                  </button>
                )}
                {relapsedQuits.length > 0 && onOpenQuits && (
                  <button
                    type="button"
                    className={styles.step}
                    style={{ width: "auto", padding: "0 16px" }}
                    onClick={() => {
                      setPreviewDate(null);
                      onOpenQuits();
                    }}
                  >
                    View relapsed quits
                  </button>
                )}
              </>
            }
          >
            {wentWellCount === 0 && didntGoWellCount === 0 ? (
              <p>Nothing was tracked on this day.</p>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                {wentWellCount > 0 && (
                  <div>
                    <strong style={{ display: "block", marginBottom: 8 }}>
                      What went well
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: 16 }}>
                      {completedHabits.map(({ habit, count, settings }) => (
                        <li key={habit.id}>
                          {habit.name}
                          {settings.trackingType === "counter"
                            ? ` (${count}/${settings.target}${settings.unit ? ` ${settings.unit}` : ""})`
                            : ""}
                        </li>
                      ))}
                      {onTrackQuits.map(({ quit }) => (
                        <li key={quit.id}>{quit.name} — on track</li>
                      ))}
                    </ul>
                  </div>
                )}
                {didntGoWellCount > 0 && (
                  <div>
                    <strong style={{ display: "block", marginBottom: 8 }}>
                      What didn’t go well
                    </strong>
                    <ul style={{ margin: 0, paddingLeft: 16 }}>
                      {incompleteHabits.map(({ habit, count, settings }) => (
                        <li key={habit.id}>
                          {habit.name} ({count}/{settings.target}
                          {settings.unit ? ` ${settings.unit}` : ""})
                        </li>
                      ))}
                      {relapsedQuits.map(({ quit }) => (
                        <li key={quit.id}>{quit.name} — relapsed</li>
                      ))}
                      {missedQuits.map(({ quit }) => (
                        <li key={quit.id}>{quit.name} — missed check-in</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </ConfirmDialog>
        );
      })()}
    </section>
  );
}
