import { describe, expect, it } from "vitest";
import { commandSchema } from "../cloud-tracker/contracts";
import { applyCommand, emptyTracker, type LocalHabit } from "./model";
import { moveId, sortHabits, sortQuits } from "./sort";

const makeHabit = (
  id: string,
  name: string,
  createdAt: string,
): LocalHabit => ({
  id,
  name,
  createdAt,
  settings: [
    {
      id: `${id}-s`,
      from: "2026-12-20",
      until: null,
      active: true,
      trackingType: "counter",
      target: 10,
      unit: "pages",
    },
  ],
});

describe("habit and quit sorting", () => {
  it("sorts habits by custom, start, progress, and name in asc/desc", () => {
    const rows = [
      {
        habit: makeHabit(
          "11111111-1111-4111-8111-111111111111",
          "Read",
          "2026-12-20T10:00:00.000Z",
        ),
        count: 5,
        target: 10,
      },
      {
        habit: makeHabit(
          "22222222-2222-4222-8222-222222222222",
          "Walk",
          "2026-12-19T10:00:00.000Z",
        ),
        count: 9,
        target: 10,
      },
      {
        habit: makeHabit(
          "33333333-3333-4333-8333-333333333333",
          "Meditate",
          "2026-12-21T10:00:00.000Z",
        ),
        count: 2,
        target: 10,
      },
    ];
    expect(
      sortHabits(rows, { by: "custom", order: "asc" }).map((r) => r.habit.name),
    ).toEqual(["Read", "Walk", "Meditate"]);
    expect(
      sortHabits(rows, { by: "custom", order: "desc" }).map(
        (r) => r.habit.name,
      ),
    ).toEqual(["Meditate", "Walk", "Read"]);
    expect(
      sortHabits(rows, { by: "start", order: "asc" }).map((r) => r.habit.name),
    ).toEqual(["Walk", "Read", "Meditate"]);
    expect(
      sortHabits(rows, { by: "progress", order: "desc" }).map(
        (r) => r.habit.name,
      ),
    ).toEqual(["Walk", "Read", "Meditate"]);
    expect(
      sortHabits(rows, { by: "name", order: "asc" }).map((r) => r.habit.name),
    ).toEqual(["Meditate", "Read", "Walk"]);
  });

  it("sorts quits by start, progress, and name", () => {
    const today = "2026-12-21";
    const quits = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        name: "Sugar",
        mode: "checkin" as const,
        createdAt: "2026-12-18T10:00:00.000Z",
        start: { at: "2026-12-18T10:00:00.000Z", date: "2026-12-18" },
        checkins: ["2026-12-20", "2026-12-21"], // 2/3 -> 0.667
        resets: [],
        deleted: [],
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        name: "Coffee",
        mode: "checkin" as const,
        createdAt: "2026-12-20T10:00:00.000Z",
        start: { at: "2026-12-20T10:00:00.000Z", date: "2026-12-20" },
        checkins: ["2026-12-21"], // 1/3 -> 0.333
        resets: [],
        deleted: [],
      },
    ];
    expect(
      sortQuits(quits, { by: "start", order: "asc" }, today).map((q) => q.name),
    ).toEqual(["Sugar", "Coffee"]);
    expect(
      sortQuits(quits, { by: "progress", order: "desc" }, today).map(
        (q) => q.name,
      ),
    ).toEqual(["Sugar", "Coffee"]);
    expect(
      sortQuits(quits, { by: "name", order: "asc" }, today).map((q) => q.name),
    ).toEqual(["Coffee", "Sugar"]);

    const mixed = [
      { ...quits[0], name: "AlphaAuto", mode: "automatic" as const },
      { ...quits[1], name: "ZetaManual", mode: "checkin" as const },
    ];
    expect(
      sortQuits(mixed, { by: "name", order: "asc" }, today).map((q) => q.name),
    ).toEqual(["ZetaManual", "AlphaAuto"]);
    expect(
      sortQuits(mixed, { by: "custom", order: "asc" }, today).map(
        (q) => q.name,
      ),
    ).toEqual(["ZetaManual", "AlphaAuto"]);
  });

  it("persists sort and reorder commands in tracker data", () => {
    const now = new Date("2026-12-21T18:00:00Z");
    const day = "2026-12-21";
    let n = 0;
    const id = () => `00000000-0000-4000-8000-00000000000${++n}`;
    let data = emptyTracker("America/Chicago", now);
    data = applyCommand(
      data,
      {
        type: "add",
        input: { name: "A", trackingType: "boolean", target: 1, unit: "" },
        expectedToday: day,
      },
      { now, id },
    );
    data = applyCommand(
      data,
      {
        type: "add",
        input: { name: "B", trackingType: "boolean", target: 1, unit: "" },
        expectedToday: day,
      },
      { now, id },
    );
    data = applyCommand(
      data,
      {
        type: "sort",
        target: "habits",
        sort: { by: "name", order: "desc" },
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.preferences?.habitSort).toEqual({ by: "name", order: "desc" });

    const reordered = moveId(
      data.habits.map((h) => h.id),
      data.habits[1].id,
      "up",
    );
    data = applyCommand(
      data,
      {
        type: "reorder",
        target: "habits",
        ids: reordered,
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.habits.map((h) => h.name)).toEqual(["B", "A"]);
    expect(data.preferences?.habitSort).toEqual({ by: "custom", order: "asc" });

    data = applyCommand(
      data,
      {
        type: "preferences",
        moveCompletedToBottom: true,
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.preferences?.moveCompletedToBottom).toBe(true);

    const parsed = commandSchema.parse({
      type: "preferences",
      habitView: "gallery",
      expectedToday: day,
    });
    expect(parsed.type).toBe("preferences");
    data = applyCommand(
      data,
      {
        type: "preferences",
        habitView: "gallery",
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.preferences?.habitView).toBe("gallery");
  });

  it("moves completed habits to the bottom while preserving relative order", () => {
    const rows = [
      {
        habit: makeHabit(
          "11111111-1111-4111-8111-111111111111",
          "First",
          "2026-12-20T10:00:00.000Z",
        ),
        count: 10,
        target: 10,
      },
      {
        habit: makeHabit(
          "22222222-2222-4222-8222-222222222222",
          "Second",
          "2026-12-20T11:00:00.000Z",
        ),
        count: 3,
        target: 10,
      },
      {
        habit: makeHabit(
          "33333333-3333-4333-8333-333333333333",
          "Third",
          "2026-12-20T12:00:00.000Z",
        ),
        count: 10,
        target: 10,
      },
      {
        habit: makeHabit(
          "44444444-4444-4444-8444-444444444444",
          "Fourth",
          "2026-12-20T13:00:00.000Z",
        ),
        count: 0,
        target: 10,
      },
    ];
    expect(
      sortHabits(rows, { by: "custom", order: "asc" }, true).map(
        (r) => r.habit.name,
      ),
    ).toEqual(["Second", "Fourth", "First", "Third"]);
  });
});
