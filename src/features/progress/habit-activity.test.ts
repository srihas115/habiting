import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { localDateAt } from "../../domain/dates";
import {
  applyCommand,
  emptyTracker,
  type TrackerCommand,
  type TrackerData,
} from "../local-tracker/model";
import { describeHabitDay, habitActivity } from "./habit-activity";

type CommandInput = TrackerCommand extends infer Command
  ? Command extends TrackerCommand
    ? Omit<Command, "expectedToday">
    : never
  : never;

function command(data: TrackerData, day: string, input: CommandInput) {
  return applyCommand(
    data,
    { ...input, expectedToday: day } as TrackerCommand,
    { now: new Date(`${day}T18:00:00Z`), id: randomUUID },
  );
}
function add(data: TrackerData, day: string, target: number) {
  return command(data, day, {
    type: "add",
    input: {
      name: "Synthetic reading",
      trackingType: "counter",
      target,
      unit: "pages",
    },
  });
}
function log(
  data: TrackerData,
  day: string,
  count: number,
  habitId = data.habits[0].id,
) {
  for (let i = 0; i < count; i++)
    data = command(data, day, {
      type: "delta",
      habitId,
      date: day,
      delta: 1,
    });
  return data;
}

describe("per-habit annual activity", () => {
  it("keeps unstarted habits untracked and distinguishes post-start zeroes", () => {
    let data = add(emptyTracker("America/Chicago"), "2026-12-21", 4);
    const unstarted = habitActivity(
      data.habits[0],
      data.progress,
      "2026-12-23",
    );
    expect(unstarted.days).toHaveLength(365);
    expect(unstarted.days.at(-1)).toMatchObject({
      date: "2026-12-23",
      fraction: null,
      count: null,
      level: null,
      recorded: false,
    });
    expect(unstarted).toMatchObject({
      tracked: 0,
      withProgress: 0,
      complete: 0,
      average: null,
    });
    data = log(data, "2026-12-22", 1);
    const history = habitActivity(data.habits[0], data.progress, "2026-12-23");
    expect(history.days.at(-3)).toMatchObject({
      date: "2026-12-21",
      fraction: null,
      level: null,
    });
    expect(history.days.at(-1)).toMatchObject({
      date: "2026-12-23",
      fraction: 0,
      count: 0,
      target: 4,
      level: 0,
      recorded: false,
    });
    expect(history).toMatchObject({
      tracked: 2,
      withProgress: 1,
      complete: 0,
      average: 12.5,
    });
    expect(describeHabitDay(history.days.at(-1)!)).toContain(
      "no progress recorded",
    );
  });
  it("keeps historical denominators through edits and excludes deleted gaps from averages", () => {
    let data = add(emptyTracker("America/Chicago"), "2026-12-19", 4);
    data = log(data, "2026-12-19", 2);
    const habitId = data.habits[0].id;
    data = command(data, "2026-12-20", {
      type: "edit",
      habitId,
      input: {
        name: "Synthetic reading",
        trackingType: "counter",
        target: 8,
        unit: "pages",
      },
      startsToday: true,
    });
    data = log(data, "2026-12-20", 4);
    data = command(data, "2026-12-21", {
      type: "active",
      habitId,
      active: false,
      startsToday: true,
    });
    data = command(data, "2026-12-23", {
      type: "active",
      habitId,
      active: true,
      startsToday: true,
    });
    data = log(data, "2026-12-23", 8);
    const history = habitActivity(data.habits[0], data.progress, "2026-12-23");
    expect(
      history.days.slice(-5).map((d) => [d.date, d.fraction, d.target]),
    ).toEqual([
      ["2026-12-19", 0.5, 4],
      ["2026-12-20", 0.5, 8],
      ["2026-12-21", null, null],
      ["2026-12-22", null, null],
      ["2026-12-23", 1, 8],
    ]);
    expect(history).toMatchObject({ tracked: 3, withProgress: 3, complete: 1 });
    expect(history.average).toBeCloseTo(200 / 3, 12);
  });
  it("uses proportional intensity and never includes another habit's progress", () => {
    let data = add(emptyTracker("UTC"), "2026-12-19", 4);
    for (const [day, count] of [
      ["2026-12-19", 1],
      ["2026-12-20", 2],
      ["2026-12-21", 3],
      ["2026-12-22", 4],
    ] as const)
      data = log(data, day, count);
    data = add(data, "2026-12-23", 1);
    data = log(data, "2026-12-23", 1, data.habits[1].id);
    const history = habitActivity(data.habits[0], data.progress, "2026-12-23");
    expect(history.days.slice(-5).map((d) => d.level)).toEqual([1, 2, 3, 4, 0]);
    expect(history).toMatchObject({
      average: 50,
      withProgress: 4,
      complete: 1,
      tracked: 5,
    });
  });
  it("treats unchecking the first day as unstarted again, while keeping later-started zeroes recorded", () => {
    let data = command(emptyTracker("UTC"), "2026-12-22", {
      type: "add",
      input: {
        name: "Synthetic checkbox",
        trackingType: "boolean",
        target: 1,
        unit: "",
      },
    });
    const habitId = data.habits[0].id;
    data = command(data, "2026-12-22", {
      type: "check",
      habitId,
      date: "2026-12-22",
      checked: true,
      expectedVersion: 0,
    });
    expect(
      habitActivity(data.habits[0], data.progress, "2026-12-23").complete,
    ).toBe(1);
    data = command(data, "2026-12-22", {
      type: "check",
      habitId,
      date: "2026-12-22",
      checked: false,
      expectedVersion: 1,
    });
    expect(
      habitActivity(data.habits[0], data.progress, "2026-12-23").days.at(-2),
    ).toMatchObject({ fraction: null, level: null, recorded: false });

    data = command(data, "2026-12-22", {
      type: "check",
      habitId,
      date: "2026-12-22",
      checked: true,
      expectedVersion: 2,
    });
    data = command(data, "2026-12-23", {
      type: "check",
      habitId,
      date: "2026-12-23",
      checked: true,
      expectedVersion: 0,
    });
    data = command(data, "2026-12-23", {
      type: "check",
      habitId,
      date: "2026-12-23",
      checked: false,
      expectedVersion: 1,
    });
    const history = habitActivity(data.habits[0], data.progress, "2026-12-23");
    expect(history.days.at(-1)).toMatchObject({ level: 0, recorded: true });
    expect(describeHabitDay(history.days.at(-1)!)).not.toContain(
      "no progress recorded",
    );
  });
  it("lays out 53 Sunday-first weeks with blank padding, covering leap day and DST exactly once", () => {
    const data = add(emptyTracker("America/Chicago"), "2027-01-01", 1);
    const history = habitActivity(data.habits[0], data.progress, "2028-03-13");
    expect(history.weeks).toHaveLength(53);
    const dates = history.weeks
      .flat()
      .filter((d) => d !== null)
      .map((d) => d.date);
    expect(new Set(dates).size).toBe(365);
    expect(dates.filter((d) => d === "2028-02-29")).toHaveLength(1);
    expect(dates.at(-1)).toBe("2028-03-13");
    for (const week of history.weeks)
      for (const [index, day] of week.entries())
        if (day)
          expect(new Date(`${day.date}T12:00:00Z`).getUTCDay()).toBe(index);
    const accountToday = localDateAt(
      new Date("2026-11-02T01:30:00Z"),
      "America/Chicago",
    );
    expect(
      habitActivity(data.habits[0], [], accountToday).days.at(-1)?.date,
    ).toBe("2026-11-01");
  });
  it("leaves the average null when no dates were eligible and gives small increments visible credit", () => {
    let data = add(emptyTracker("UTC"), "2026-12-23", 100);
    expect(habitActivity(data.habits[0], [], "2026-12-22").average).toBeNull();
    data = log(data, "2026-12-23", 1);
    expect(
      habitActivity(data.habits[0], data.progress, "2026-12-23").days.at(-1),
    ).toMatchObject({ fraction: 0.01, level: 1 });
  });
});
