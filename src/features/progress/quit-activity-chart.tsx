"use client";

import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { shiftDate } from "../local-tracker/model";
import type { Quit } from "../quit/model";
import { describeQuitDay, quitActivity } from "./quit-activity";
import styles from "./quit-activity-chart.module.css";

const step = 15;
const left = 32;
const top = 22;
const vStep = 24;
const vCell = 18;
const vLeft = 34;
const vTop = 20;
const vDays = ["S", "M", "T", "W", "T", "F", "S"];
const shortMonth = (date: string) =>
  new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );

/** Annual GitHub-style activity grid for a single quit, with keyboard/touch date inspection. */
export function QuitActivityChart({
  quit,
  today,
}: {
  quit: Quit;
  today: string;
}) {
  const chartTitle = useId();
  const dateId = useId();
  const scroller = useRef<HTMLDivElement>(null);
  const vScroller = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const history = useMemo(() => quitActivity(quit, today), [quit, today]);
  const date =
    (picked ?? today) < history.start
      ? history.start
      : (picked ?? today) > today
        ? today
        : (picked ?? today);
  const detail = history.days.find((day) => day.date === date)!;

  useEffect(() => {
    const element = scroller.current;
    if (element) element.scrollLeft = element.scrollWidth;
    const vEl = vScroller.current;
    if (vEl) vEl.scrollTop = vEl.scrollHeight;
  }, []);

  useEffect(() => {
    const element = scroller.current;
    const weekIndex = history.weeks.findIndex((week) =>
      week.some((day) => day?.date === date),
    );
    if (element) {
      const x = left + weekIndex * step;
      if (x < element.scrollLeft) element.scrollLeft = x;
      else if (x + step > element.scrollLeft + element.clientWidth)
        element.scrollLeft = x + step - element.clientWidth;
    }
    const vEl = vScroller.current;
    if (vEl) {
      const y = vTop + weekIndex * vStep;
      if (y < vEl.scrollTop) vEl.scrollTop = y;
      else if (y + vStep > vEl.scrollTop + vEl.clientHeight)
        vEl.scrollTop = y + vStep - vEl.clientHeight;
    }
  }, [date, history]);

  const months = history.weeks.flatMap((week, index) => {
    const first = week.find((day) => day?.date.endsWith("-01"));
    if (first) return [{ date: first.date, column: index }];
    if (
      index === 0 &&
      !history.weeks
        .slice(0, 3)
        .some((w) => w.some((d) => d?.date.endsWith("-01")))
    )
      return [{ date: history.start, column: 0 }];
    return [];
  });

  return (
    <section
      className={styles.activity}
      aria-label={`${quit.name} activity history`}
    >
      <div className={styles.heading}>
        <h3>Past year</h3>
        <p>
          {history.onTrack} {history.onTrack === 1 ? "day" : "days"} on track
        </p>
      </div>
      <div
        className={`${styles.scroll} ${styles.horizontalOnly}`}
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label={`${quit.name} daily activity chart`}
      >
        <svg
          className={styles.chart}
          width={left + history.weeks.length * step + 2}
          height={top + 7 * step + 2}
          role="img"
          aria-labelledby={chartTitle}
        >
          <title id={chartTitle}>
            {quit.name}: daily quit history from {history.start} to {today}.{" "}
            {history.onTrack} days on track; {history.resets} relapses. Use the
            date controls below to inspect each day.
          </title>
          {months.map((month) => (
            <text key={month.date} x={left + month.column * step} y={11}>
              {shortMonth(month.date)}
            </text>
          ))}
          {["Mon", "Wed", "Fri"].map((name, i) => (
            <text key={name} x={0} y={top + (i * 2 + 1) * step + 9}>
              {name}
            </text>
          ))}
          {history.weeks.flatMap((week, column) =>
            week.map(
              (day, row) =>
                day && (
                  <rect
                    key={day.date}
                    x={left + column * step}
                    y={top + row * step}
                    width={11}
                    height={11}
                    rx={2}
                    className={`${styles.cell} ${day.date === date ? styles.selected : ""}`}
                    data-state={day.state}
                  >
                    <title>{describeQuitDay(day)}</title>
                  </rect>
                ),
            ),
          )}
        </svg>
      </div>
      <div
        className={`${styles.vScroll} ${styles.verticalOnly}`}
        ref={vScroller}
        tabIndex={0}
        role="region"
        aria-label={`${quit.name} vertical daily activity chart`}
      >
        <svg
          className={styles.vChart}
          width={vLeft + 7 * vStep + 2}
          height={vTop + history.weeks.length * vStep + 2}
          role="img"
          aria-label={`${quit.name}: daily quit history from ${history.start} to ${today}`}
        >
          {vDays.map((name, i) => (
            <text
              key={`${name}-${i}`}
              x={vLeft + i * vStep + vCell / 2}
              y={11}
              textAnchor="middle"
            >
              {name}
            </text>
          ))}
          {months.map((month) => (
            <text key={month.date} x={0} y={vTop + month.column * vStep + 13}>
              {shortMonth(month.date)}
            </text>
          ))}
          {history.weeks.flatMap((week, row) =>
            week.map(
              (day, column) =>
                day && (
                  <rect
                    key={day.date}
                    x={vLeft + column * vStep}
                    y={vTop + row * vStep}
                    width={vCell}
                    height={vCell}
                    rx={3}
                    className={`${styles.cell} ${day.date === date ? styles.selected : ""}`}
                    data-state={day.state}
                  >
                    <title>{describeQuitDay(day)}</title>
                  </rect>
                ),
            ),
          )}
        </svg>
      </div>
      <div className={styles.legend} aria-label="Activity legend">
        <span>
          <i
            className={styles.swatch}
            data-state="untracked"
            aria-hidden="true"
          />
          Not tracked
        </span>
        <span>
          <i className={styles.swatch} data-state="missed" aria-hidden="true" />
          Missed
        </span>
        <span>
          <i className={styles.swatch} data-state="reset" aria-hidden="true" />
          Relapse
        </span>
        <span>
          <i
            className={styles.swatch}
            data-state="confirmed"
            aria-hidden="true"
          />
          On track
        </span>
      </div>
      <dl className={styles.summary}>
        <div>
          <dt>On track</dt>
          <dd>{history.onTrack}</dd>
        </div>
        <div>
          <dt>Relapses</dt>
          <dd>{history.resets}</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>
            {history.best} {history.best === 1 ? "day" : "days"}
          </dd>
        </div>
      </dl>
      <div className={styles.inspect}>
        <div className={styles.date}>
          <label htmlFor={dateId}>Inspect a day</label>
          <input
            id={dateId}
            type="date"
            min={history.start}
            max={today}
            value={date}
            onChange={(event) => {
              if (event.target.validity.valid && event.target.value)
                setPicked(event.target.value);
            }}
          />
        </div>
        <div className={styles.steps}>
          <button
            type="button"
            aria-label={`Previous day in ${quit.name} history`}
            disabled={date <= history.start}
            onClick={() => setPicked(shiftDate(date, -1))}
          >
            <IconChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Next day in ${quit.name} history`}
            disabled={date >= today}
            onClick={() => setPicked(shiftDate(date, 1))}
          >
            <IconChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className={styles.detail} role="status">
        {describeQuitDay(detail)}
      </p>
    </section>
  );
}
