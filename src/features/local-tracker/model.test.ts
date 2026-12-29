import { beforeEach, describe, expect, it } from "vitest";
import {
  applyCommand,
  purgeExpired,
  dayView,
  emptyTracker,
  formatBackup,
  isSingleEmoji,
  parseBackup,
  serializeTracker,
  settingsOn,
  shiftDate,
  validateTracker,
  type HabitInput,
  type TrackerCommand,
  type TrackerData,
} from "./model";
import { mutateStored, readStored, STORAGE_KEY } from "./store";
import { quitDaySummary } from "../quit/model";

let sequence = 0;
const id = () =>
  `00000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`;
const day = "2026-12-21";
const now = new Date("2026-12-21T18:00:00Z");
const input = (name = "Read", target = 10): HabitInput => ({
  name,
  target,
  trackingType: "counter",
  unit: "pages",
});
function command(
  data: TrackerData,
  value: Omit<Extract<TrackerCommand, { type: "delta" }>, "expectedToday">,
) {
  return applyCommand(data, { ...value, expectedToday: day }, { now, id });
}
function add(data = emptyTracker("America/Chicago"), habit = input()) {
  return applyCommand(
    data,
    { type: "add", input: habit, expectedToday: day },
    { now, id },
  );
}
function increment(data: TrackerData, habitId: string, times: number) {
  for (let i = 0; i < times; i++)
    data = command(data, { type: "delta", habitId, date: day, delta: 1 });
  return data;
}
beforeEach(() => {
  sequence = 0;
});

describe("local tracking commands", () => {
  it("starts with no fabricated habits, progress or score", () => {
    const data = emptyTracker("America/Chicago");
    expect(data.habits).toEqual([]);
    expect(data.progress).toEqual([]);
    expect(dayView(data, day).score).toBeNull();
    const next = add(data);
    // Unstarted habit stays visible in the list but out of the score until first log.
    expect(dayView(next, day).rows).toHaveLength(1);
    expect(dayView(next, day).rows[0]!.startedDate).toBeNull();
    expect(dayView(next, day).score).toBeNull();
    expect(dayView(next, "2026-12-20").score).toBeNull();
    const started = increment(next, next.habits[0].id, 1);
    expect(dayView(started, day).score).toBe(10);
    // Decrementing back to 0 un-starts the habit again.
    const undone = command(started, {
      type: "delta",
      habitId: next.habits[0].id,
      date: day,
      delta: -1,
    });
    expect(dayView(undone, day).score).toBeNull();
    expect(dayView(undone, day).rows[0]!.startedDate).toBeNull();
    expect(data.habits).toHaveLength(0);
  });
  it("matches the 64.1667 to 66.6667 proportional scoring regression", () => {
    let data = add(undefined, input("Water", 3));
    data = add(data, input("Read", 10));
    data = add(data, {
      ...input("Move", 1),
      trackingType: "boolean",
      unit: "",
    });
    // Start Pause on an earlier day so all four habits are eligible for the
    // classic [2/3, 9/10, 1, 0] regression check on `day`.
    const earlierNow = new Date("2026-12-20T18:00:00Z");
    data = applyCommand(
      data,
      {
        type: "add",
        expectedToday: "2026-12-20",
        input: { ...input("Pause", 1), trackingType: "boolean", unit: "" },
      },
      { now: earlierNow, id },
    );
    data = applyCommand(
      data,
      {
        type: "check",
        habitId: data.habits[3].id,
        date: "2026-12-20",
        checked: true,
        expectedVersion: 0,
        expectedToday: "2026-12-20",
      },
      { now: earlierNow, id },
    );
    data = increment(data, data.habits[0].id, 2);
    data = increment(data, data.habits[1].id, 9);
    data = applyCommand(
      data,
      {
        type: "check",
        habitId: data.habits[2].id,
        date: day,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBeCloseTo(64.1666666667);
    expect(dayView(data, day).completed).toBe(1);
    data = increment(data, data.habits[1].id, 1);
    expect(dayView(data, day).score).toBeCloseTo(66.6666666667);
    expect(dayView(data, day).completed).toBe(2);
  });
  it("bounds counters and permits corrections after completion", () => {
    let data = add(undefined, input("Water", 3));
    const habitId = data.habits[0].id;
    data = command(data, { type: "delta", habitId, date: day, delta: -1 });
    expect(data.progress[0].count).toBe(0);
    data = increment(data, habitId, 8);
    expect(data.progress[0].count).toBe(3);
    data = command(data, { type: "delta", habitId, date: day, delta: -1 });
    expect(data.progress[0].count).toBe(2);
  });
  it("uses explicit checkbox state and rejects stale versions", () => {
    let data = add(undefined, { ...input("Move", 1), trackingType: "boolean" });
    const request = {
      type: "check" as const,
      habitId: data.habits[0].id,
      date: day,
      checked: true,
      expectedVersion: 0,
      expectedToday: day,
    };
    data = applyCommand(data, request, { now, id });
    expect(() => applyCommand(data, request, { now, id })).toThrow(
      "Another tab",
    );
    data = applyCommand(
      data,
      { ...request, checked: false, expectedVersion: 1 },
      { now, id },
    );
    expect(data.progress[0].count).toBe(0);
  });
  it("versions tomorrow's target and retains yesterday's fraction and unit", () => {
    let data = add(undefined, input("Water", 3));
    const habitId = data.habits[0].id;
    data = increment(data, habitId, 2);
    data = applyCommand(
      data,
      {
        type: "edit",
        habitId,
        input: { ...input("Water", 6), unit: "cups" },
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBeCloseTo(200 / 3);
    expect(settingsOn(data.habits[0], day)?.target).toBe(3);
    expect(settingsOn(data.habits[0], "2026-12-22")?.target).toBe(6);
    expect(data.progress[0].unitSnapshot).toBe("pages");
    const tomorrow = new Date("2026-12-22T18:00:00Z");
    data = applyCommand(
      data,
      {
        type: "delta",
        habitId,
        date: "2026-12-22",
        delta: 1,
        expectedToday: "2026-12-22",
      },
      { now: tomorrow, id },
    );
    expect(dayView(data, "2026-12-22").score).toBeCloseTo(100 / 6);
    expect(dayView(data, day).score).toBeCloseTo(200 / 3);
  });
  it("replaces an unused next-day edit without overlapping history", () => {
    let data = add();
    const habitId = data.habits[0].id;
    for (const target of [20, 30, 10])
      data = applyCommand(
        data,
        {
          type: "edit",
          habitId,
          input: input("Read", target),
          expectedToday: day,
        },
        { now, id },
      );
    expect(data.habits[0].settings).toHaveLength(1);
    expect(data.habits[0].settings[0].until).toBeNull();
  });
  it("preserves archive gaps and opens restore intervals tomorrow", () => {
    let data = add();
    const habitId = data.habits[0].id;
    data = increment(data, habitId, 1);
    data = applyCommand(
      data,
      { type: "active", habitId, active: false, expectedToday: day },
      { now, id },
    );
    expect(dayView(data, day).total).toBe(1);
    expect(dayView(data, "2026-12-22").score).toBeNull();
    data = applyCommand(
      data,
      { type: "active", habitId, active: true, expectedToday: "2026-12-23" },
      { now: new Date("2026-12-23T18:00:00Z"), id },
    );
    expect(dayView(data, "2026-12-23").score).toBeNull();
    expect(dayView(data, "2026-12-24").score).toBe(0);
  });
  it("rejects writes after midnight and starts the next day without overwriting history", () => {
    let data = add();
    data = increment(data, data.habits[0].id, 4);
    const next = new Date("2026-12-22T06:00:00Z");
    expect(() =>
      applyCommand(
        data,
        {
          type: "delta",
          habitId: data.habits[0].id,
          date: day,
          delta: 1,
          expectedToday: day,
        },
        { now: next, id },
      ),
    ).toThrow("new day");
    expect(dayView(data, "2026-12-22").score).toBe(0);
    expect(dayView(data, day).score).toBe(40);
  });
  it("supports past-day corrections using the original settings", () => {
    let data = add();
    const habitId = data.habits[0].id;
    data = applyCommand(
      data,
      {
        type: "delta",
        habitId,
        date: day,
        delta: 1,
        expectedToday: "2026-12-22",
      },
      { now: new Date("2026-12-22T18:00:00Z"), id },
    );
    expect(data.progress[0].date).toBe(day);
    expect(data.progress[0].recordedTimeZone).toBe("America/Chicago");
    expect(dayView(data, day).score).toBe(10);
  });
  it("rejects future and pre-creation dates and invalid targets", () => {
    const data = add();
    for (const date of ["2026-12-20", "2026-12-22"])
      expect(() =>
        command(data, {
          type: "delta",
          habitId: data.habits[0].id,
          date,
          delta: 1,
        }),
      ).toThrow("eligible date");
    expect(() => add(undefined, input("bad", 0))).toThrow();
    expect(() =>
      add(undefined, { ...input("bad", 2), trackingType: "boolean" }),
    ).toThrow();
  });
  it("uses calendar date arithmetic across DST", () => {
    expect(shiftDate("2026-03-08", -1)).toBe("2026-03-07");
    expect(shiftDate("2026-11-01", 1)).toBe("2026-11-02");
  });
});

describe("local backups and storage", () => {
  it("round-trips complete history and progress without recalculation", () => {
    const data = increment(add(), "00000000-0000-4000-8000-000000000001", 4);
    expect(parseBackup(serializeTracker(data))).toEqual(data);
  });
  it("rejects unknown formats, duplicate parents, forged snapshots and overlapping history", () => {
    const data = increment(add(), "00000000-0000-4000-8000-000000000001", 1);
    expect(() => parseBackup('{"version":99}')).toThrow();
    expect(() =>
      validateTracker({ ...data, habits: [...data.habits, data.habits[0]] }),
    ).toThrow("Duplicate habit");
    expect(() =>
      validateTracker({
        ...data,
        progress: [{ ...data.progress[0], targetSnapshot: 99 }],
      }),
    ).toThrow("Invalid daily progress");
    const overlap = structuredClone(data);
    overlap.habits[0].settings.push({
      ...overlap.habits[0].settings[0],
      id: id(),
    });
    expect(() => validateTracker(overlap)).toThrow("Invalid settings history");
    expect(() => parseBackup(" ".repeat(2_000_001))).toThrow("too large");
  });
  it("reads fresh storage for consecutive deltas instead of overwriting a stale view", () => {
    let raw = serializeTracker(add(undefined, input("Water", 3)));
    const storage = {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value;
      },
    };
    const request = {
      type: "delta" as const,
      habitId: "00000000-0000-4000-8000-000000000001",
      date: day,
      delta: 1 as const,
      expectedToday: day,
    };
    mutateStored(storage, request, now, id);
    mutateStored(storage, request, now, id);
    expect(readStored(storage)?.progress[0].count).toBe(2);
  });
  it("does not overwrite corrupt data or a previous save on quota failure", () => {
    let raw = "not json";
    const storage = {
      getItem: () => raw,
      setItem: () => {
        throw new Error("quota");
      },
    };
    const request = {
      type: "delta" as const,
      habitId: "00000000-0000-4000-8000-000000000001",
      date: day,
      delta: 1 as const,
      expectedToday: day,
    };
    expect(() => mutateStored(storage, request, now, id)).toThrow();
    expect(raw).toBe("not json");
    raw = serializeTracker(add());
    const previous = raw;
    expect(() => mutateStored(storage, request, now, id)).toThrow("quota");
    expect(raw).toBe(previous);
    expect(STORAGE_KEY).toBe("habiting.local-tracker.v1");
  });
});

describe("account timezone setting", () => {
  it("changes the zone from now on and preserves recorded days", () => {
    let data = add(emptyTracker("America/Chicago"));
    const habitId = data.habits[0].id;
    data = increment(data, habitId, 3);
    const before = structuredClone(data);
    const moved = applyCommand(
      data,
      { type: "timezone", timeZone: "Asia/Tokyo", expectedToday: day },
      { now, id },
    );
    expect(moved.timeZone).toBe("Asia/Tokyo");
    // Dates, counts, settings and the recorded zone of past days are untouched.
    expect(moved.progress).toEqual(before.progress);
    expect(moved.progress[0].recordedTimeZone).toBe("America/Chicago");
    expect(moved.habits).toEqual(before.habits);
    expect(dayView(moved, day).score).toBeCloseTo(30);
    // The source document is not mutated.
    expect(data.timeZone).toBe("America/Chicago");
  });

  it("rejects invalid zones and stale days, and survives backup round trips", () => {
    const data = add(emptyTracker("America/Chicago"));
    expect(() =>
      applyCommand(
        data,
        { type: "timezone", timeZone: "Mars/Olympus", expectedToday: day },
        { now, id },
      ),
    ).toThrow();
    expect(() =>
      applyCommand(
        data,
        {
          type: "timezone",
          timeZone: "Asia/Tokyo",
          expectedToday: "2026-12-20",
        },
        { now, id },
      ),
    ).toThrow(/new day/);
    const moved = applyCommand(
      data,
      { type: "timezone", timeZone: "UTC", expectedToday: day },
      { now, id },
    );
    expect(parseBackup(serializeTracker(moved)).timeZone).toBe("UTC");
  });
});

describe("habit emoji icons", () => {
  it("accepts exactly one emoji, including skin tones, flags and ZWJ sequences", () => {
    for (const ok of ["📚", "🧘🏽", "🇮🇳", "👩‍💻", "❤️", "1️⃣"])
      expect(isSingleEmoji(ok), ok).toBe(true);
    for (const bad of ["", "a", "ab", "📚📚", "📚a", " ", "<svg>", "123"])
      expect(isSingleEmoji(bad), bad).toBe(false);
  });

  it("is optional, saved on add, changes immediately on edit and can be cleared", () => {
    let data = add(emptyTracker("America/Chicago"), { ...input(), icon: "📚" });
    const habitId = data.habits[0]!.id;
    expect(data.habits[0]!.icon).toBe("📚");
    const settings = data.habits[0]!.settings;
    data = applyCommand(
      data,
      {
        type: "edit",
        habitId,
        input: { ...input(), icon: "🧘" },
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.habits[0]!.icon).toBe("🧘");
    // An icon change alone does not schedule a new dated setting.
    expect(data.habits[0]!.settings).toEqual(settings);
    data = applyCommand(
      data,
      { type: "edit", habitId, input: input(), expectedToday: day },
      { now, id },
    );
    expect(data.habits[0]!.icon).toBeUndefined();
    expect("icon" in data.habits[0]!).toBe(false);
  });

  it("keeps old data without icons valid and rejects a stored non-emoji icon", () => {
    const old = add();
    expect(validateTracker(old).habits[0]!.icon).toBeUndefined();
    expect(() =>
      parseBackup(
        serializeTracker({
          ...old,
          habits: [{ ...old.habits[0]!, icon: "not an emoji" }],
        }),
      ),
    ).toThrow();
    expect(() =>
      add(emptyTracker("America/Chicago"), { ...input(), icon: "x" }),
    ).toThrow();
  });
});

describe("edits that start today", () => {
  const yesterday = "2026-12-20";
  const earlier = new Date("2026-12-20T18:00:00Z");
  function edit(
    data: TrackerData,
    habitId: string,
    value: HabitInput,
    startsToday: boolean,
  ) {
    return applyCommand(
      data,
      { type: "edit", habitId, input: value, startsToday, expectedToday: day },
      { now, id },
    );
  }
  const checkbox: HabitInput = {
    name: "Water",
    trackingType: "boolean",
    target: 1,
    unit: "",
  };
  const counter = (target: number): HabitInput => ({
    name: "Water",
    trackingType: "counter",
    target,
    unit: "glasses",
  });

  it("switches a checkbox to a counter today, carrying a check over as 1 and keeping yesterday", () => {
    let data = applyCommand(
      emptyTracker("UTC"),
      { type: "add", input: checkbox, expectedToday: yesterday },
      { now: earlier, id },
    );
    const habitId = data.habits[0]!.id;
    data = applyCommand(
      data,
      {
        type: "check",
        habitId,
        date: yesterday,
        checked: true,
        expectedVersion: 0,
        expectedToday: yesterday,
      },
      { now: earlier, id },
    );
    data = applyCommand(
      data,
      {
        type: "check",
        habitId,
        date: day,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id },
    );
    data = edit(data, habitId, counter(3), true);
    const today = dayView(data, day).rows[0]!;
    expect(today.settings).toMatchObject({
      trackingType: "counter",
      target: 3,
    });
    expect(today.count).toBe(1);
    expect(today.fraction).toBeCloseTo(1 / 3);
    const before = dayView(data, yesterday).rows[0]!;
    expect(before.settings).toMatchObject({
      trackingType: "boolean",
      target: 1,
    });
    expect(before.fraction).toBe(1);
    data = command(data, { type: "delta", habitId, date: day, delta: 1 });
    expect(dayView(data, day).rows[0]!.count).toBe(2);
    expect(validateTracker(data)).toEqual(data);
  });

  it("caps today's count at a lower target and replaces a change scheduled for tomorrow", () => {
    let data = add(emptyTracker("UTC"), counter(10));
    const habitId = data.habits[0]!.id;
    data = increment(data, habitId, 7);
    data = edit(data, habitId, counter(20), false);
    expect(settingsOn(data.habits[0]!, "2026-12-22")!.target).toBe(20);
    data = edit(data, habitId, counter(5), true);
    expect(dayView(data, day).rows[0]!).toMatchObject({
      count: 5,
      fraction: 1,
    });
    expect(settingsOn(data.habits[0]!, "2026-12-22")!.target).toBe(5);
    expect(data.habits[0]!.settings).toHaveLength(1);
  });

  it("keeps a pending archive and still defaults to tomorrow without the choice", () => {
    let data = add(emptyTracker("UTC"), counter(4));
    const habitId = data.habits[0]!.id;
    data = applyCommand(
      data,
      { type: "active", habitId, active: false, expectedToday: day },
      { now, id },
    );
    data = edit(data, habitId, counter(6), true);
    expect(settingsOn(data.habits[0]!, day)!.target).toBe(6);
    expect(settingsOn(data.habits[0]!, "2026-12-22")!.active).toBe(false);
    let later = add(emptyTracker("UTC"), counter(4));
    later = applyCommand(
      later,
      {
        type: "edit",
        habitId: later.habits[0]!.id,
        input: counter(6),
        expectedToday: day,
      },
      { now, id },
    );
    expect(settingsOn(later.habits[0]!, day)!.target).toBe(4);
    expect(settingsOn(later.habits[0]!, "2026-12-22")!.target).toBe(6);
  });
});

describe("deleting and restoring habits", () => {
  function setActive(
    data: TrackerData,
    habitId: string,
    active: boolean,
    startsToday?: boolean,
  ) {
    return applyCommand(
      data,
      {
        type: "active",
        habitId,
        active,
        ...(startsToday ? { startsToday } : {}),
        expectedToday: day,
      },
      { now, id },
    );
  }

  it("deletes right away: gone from today, today's progress discarded, earlier days kept", () => {
    let data = applyCommand(
      emptyTracker("UTC"),
      { type: "add", input: input("Read", 10), expectedToday: "2026-12-20" },
      { now: new Date("2026-12-20T18:00:00Z"), id },
    );
    const habitId = data.habits[0]!.id;
    data = applyCommand(
      data,
      {
        type: "delta",
        habitId,
        date: "2026-12-20",
        delta: 1,
        expectedToday: day,
      },
      { now, id },
    );
    data = increment(data, habitId, 4);
    data = setActive(data, habitId, false, true);
    expect(dayView(data, day).rows).toHaveLength(0);
    expect(dayView(data, day).score).toBeNull();
    expect(data.progress.filter((row) => row.date === day)).toHaveLength(0);
    expect(dayView(data, "2026-12-20").rows[0]!.count).toBe(1);
    expect(settingsOn(data.habits[0]!, "2026-12-22")!.active).toBe(false);

    data = setActive(data, habitId, true, true);
    expect(dayView(data, day).rows[0]!).toMatchObject({ count: 0 });
    expect(settingsOn(data.habits[0]!, day)!).toMatchObject({
      active: true,
      target: 10,
    });
    expect(dayView(data, "2026-12-20").rows[0]!.count).toBe(1);
    expect(validateTracker(data)).toEqual(data);
  });

  it("deletes from tomorrow by default, keeping today's progress", () => {
    let data = add();
    const habitId = data.habits[0]!.id;
    data = increment(data, habitId, 3);
    data = setActive(data, habitId, false);
    expect(dayView(data, day).rows[0]!.count).toBe(3);
    expect(settingsOn(data.habits[0]!, "2026-12-22")!.active).toBe(false);
  });

  it("deletes a habit created today and restores it the same day", () => {
    let data = add();
    const habitId = data.habits[0]!.id;
    data = setActive(data, habitId, false, true);
    expect(data.habits[0]!.settings).toHaveLength(1);
    expect(dayView(data, day).rows).toHaveLength(0);
    data = setActive(data, habitId, true, true);
    expect(dayView(data, day).rows).toHaveLength(1);
  });

  it("stores the delete-timing preference and rejects unknown values", () => {
    let data = emptyTracker("UTC");
    expect(data.preferences).toBeUndefined();
    data = applyCommand(
      data,
      { type: "preferences", deleteTiming: "ask", expectedToday: day },
      { now, id },
    );
    expect(data.preferences).toEqual({ deleteTiming: "ask" });
    expect(() =>
      applyCommand(
        data,
        {
          type: "preferences",
          deleteTiming: "never" as "ask",
          expectedToday: day,
        },
        { now, id },
      ),
    ).toThrow();
  });
});

describe("deleting all habits", () => {
  it("removes every habit and day but keeps timezone, start time and settings", () => {
    let data = add(emptyTracker("America/Chicago", now));
    data = increment(data, data.habits[0]!.id, 2);
    data = applyCommand(
      data,
      { type: "preferences", deleteTiming: "now", expectedToday: day },
      { now, id },
    );
    data = applyCommand(
      data,
      { type: "clearAll", expectedToday: day },
      { now, id },
    );
    expect(data.habits).toEqual([]);
    expect(data.progress).toEqual([]);
    expect(data).toMatchObject({
      timeZone: "America/Chicago",
      createdAt: now.toISOString(),
      preferences: { deleteTiming: "now" },
    });
    expect(dayView(data, day).score).toBeNull();
  });

  it("sets and removes an optional PIN hash in preferences", () => {
    const sampleHash = `${"a".repeat(16)}:${"b".repeat(64)}`;
    let data = emptyTracker("America/Chicago", now);
    data = applyCommand(
      data,
      { type: "preferences", pinHash: sampleHash, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.pinHash).toBe(sampleHash);
    expect(data.preferences?.hiddenPasswordHash).toBeNull();
    data = applyCommand(
      data,
      { type: "preferences", pinHash: null, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.pinHash).toBeUndefined();
  });

  it("preserves the original shared PIN for hidden items when removing a legacy app lock", () => {
    const pinHash = `${"1".repeat(16)}:${"2".repeat(64)}`;
    const data = applyCommand(
      { ...emptyTracker("America/Chicago", now), preferences: { pinHash } },
      { type: "preferences", pinHash: null, expectedToday: day },
      { now, id },
    );
    expect(data.preferences).toEqual({ hiddenPasswordHash: pinHash });
  });

  it("stores confirmQuitReset preference", () => {
    let data = emptyTracker("America/Chicago", now);
    expect(data.preferences?.confirmQuitReset).toBeUndefined();
    data = applyCommand(
      data,
      { type: "preferences", confirmQuitReset: false, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.confirmQuitReset).toBe(false);
    data = applyCommand(
      data,
      { type: "preferences", confirmQuitReset: true, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.confirmQuitReset).toBe(true);
  });
});

describe("permanently deleting habits", () => {
  it("removes only deleted habits and their whole history", () => {
    let data = add(emptyTracker("America/Chicago", now));
    data = add(data, input("Water", 8));
    const [read, water] = data.habits.map((habit) => habit.id);
    data = increment(data, read, 2);
    data = increment(data, water, 4);
    const purge = (habitIds: string[]) =>
      applyCommand(
        data,
        { type: "purge", habitIds, expectedToday: day },
        { now, id },
      );
    // Active habits (and a delete only scheduled for tomorrow) are refused.
    expect(() => purge([read])).toThrow("only deleted habits");
    data = applyCommand(
      data,
      {
        type: "active",
        habitId: read,
        active: false,
        startsToday: true,
        expectedToday: day,
      },
      { now, id },
    );
    expect(() => purge([read, water])).toThrow("only deleted habits");
    data = purge([read]);
    expect(data.habits.map((habit) => habit.id)).toEqual([water]);
    expect(data.progress.every((row) => row.habitId === water)).toBe(true);
    expect(dayView(data, day).score).toBe(50);
    expect(() => purge([read])).toThrow("no longer exists");
  });
});

describe("backup file format", () => {
  it("is indented for reading and restores to the same data", () => {
    const base = add(emptyTracker("America/Chicago", now));
    const data = increment(base, base.habits[0]!.id, 2);
    const file = formatBackup(data);
    expect(file.split("\n").length).toBeGreaterThan(10);
    expect(file).toContain('\n  "format": "habiting-local",');
    expect(file.endsWith("}\n")).toBe(true);
    expect(parseBackup(file)).toEqual(parseBackup(serializeTracker(data)));
  });
});

describe("quit commands", () => {
  const run = (data: TrackerData, value: object, at = now) =>
    applyCommand(
      data,
      { ...value, expectedToday: localDay(at) } as TrackerCommand,
      { now: at, id },
    );
  const localDay = (at: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago" }).format(
      at,
    );
  it("expires deleted records and progress at local midnight on day 30, preserving restores", () => {
    let data = add();
    const habitId = data.habits[0].id;
    data = increment(data, habitId, 1);
    data = run(data, { type: "active", habitId, active: false });
    data = run(data, {
      type: "quitAdd",
      input: { name: "Test" },
      mode: "automatic",
    });
    const quitId = data.quits![0].id;
    data = run(data, { type: "quitDelete", quitId });
    expect(purgeExpired(data, new Date("2027-01-20T05:59:59Z"))).toBe(data);
    const first = purgeExpired(data, new Date("2027-01-20T06:00:00Z"));
    expect(first.quits).toEqual([]);
    expect(first.progress).toHaveLength(1);
    const second = purgeExpired(first, new Date("2027-01-21T06:00:00Z"));
    expect(second.habits).toEqual([]);
    expect(second.progress).toEqual([]);
    const restored = run(
      data,
      { type: "quitRestore", quitId },
      new Date("2027-01-19T18:00:00Z"),
    );
    expect(
      purgeExpired(restored, new Date("2027-02-01T18:00:00Z")).quits,
    ).toHaveLength(1);
    expect(() =>
      run(
        data,
        { type: "quitRestore", quitId },
        new Date("2027-01-20T06:00:00Z"),
      ),
    ).toThrow();
  });
  it("dates earlier slips in the account zone and protects the current run", () => {
    let data = run(emptyTracker("America/Chicago", now), {
      type: "quitAdd",
      input: { name: "Test" },
      mode: "automatic",
      startedAt: "2026-12-01T12:00:00Z",
    });
    const quitId = data.quits![0].id;
    const reset = (at: string) => run(data, { type: "quitReset", quitId, at });
    expect(() => reset("2026-12-22T00:00:00Z")).toThrow("future");
    expect(() => reset("2026-11-30T00:00:00Z")).toThrow("current streak");
    data = reset("2026-12-21T05:30:00Z");
    expect(data.quits![0].resets).toEqual([
      { at: "2026-12-21T05:30:00.000Z", date: "2026-12-20" },
    ]);
    expect(() => reset("2026-12-21T05:00:00Z")).toThrow("current streak");
  });
  it("adds automatic and check-in quits, with an optional past start", () => {
    let data = emptyTracker("America/Chicago", now);
    data = run(data, {
      type: "quitAdd",
      input: { name: "Vaping" },
      mode: "automatic",
      startedAt: "2026-12-01T15:00:00.000Z",
    });
    data = run(data, {
      type: "quitAdd",
      input: { name: "Scrolling" },
      mode: "checkin",
    });
    expect(data.quits).toHaveLength(2);
    expect(data.quits![0].start).toEqual({
      at: "2026-12-01T15:00:00.000Z",
      date: "2026-12-01",
    });
    expect(data.quits![1].start.date).toBe(day);
    expect(() =>
      run(data, {
        type: "quitAdd",
        input: { name: "Later" },
        mode: "automatic",
        startedAt: "2026-12-22T15:00:00.000Z",
      }),
    ).toThrow("isn't in the future");
    expect(() =>
      run(data, {
        type: "quitAdd",
        input: { name: "Back" },
        mode: "checkin",
        startedAt: "2026-12-01T15:00:00.000Z",
      }),
    ).toThrow("start today");
    expect(parseBackup(serializeTracker(data))).toEqual(data);
  });
  it("logs slips, undoes only today's latest one, and checks in for today or yesterday", () => {
    let data = emptyTracker("America/Chicago", now);
    data = run(data, {
      type: "quitAdd",
      input: { name: "Scrolling" },
      mode: "checkin",
    });
    const quitId = data.quits![0].id;
    const tomorrow = new Date("2026-12-22T18:00:00Z");
    data = run(data, { type: "quitCheckin", quitId, date: day, checked: true });
    data = run(data, { type: "quitCheckin", quitId, date: day, checked: true });
    expect(data.quits![0].checkins).toEqual([day]);
    data = run(data, { type: "quitReset", quitId }, tomorrow);
    const slip = data.quits![0].resets[0];
    expect(slip).toEqual({ at: tomorrow.toISOString(), date: "2026-12-22" });
    expect(() =>
      run(
        data,
        { type: "quitCheckin", quitId, date: "2026-12-22", checked: true },
        tomorrow,
      ),
    ).toThrow("slip is logged");
    data = run(data, { type: "quitUndoReset", quitId, at: slip.at }, tomorrow);
    expect(data.quits![0].resets).toEqual([]);
    expect(() =>
      run(
        data,
        { type: "quitCheckin", quitId, date: "2026-12-20", checked: true },
        tomorrow,
      ),
    ).toThrow("today or yesterday");
    data = run(
      data,
      { type: "quitCheckin", quitId, date: day, checked: false },
      tomorrow,
    );
    expect(data.quits![0].checkins).toEqual([]);
  });
  it("deletes, restores and permanently removes quits", () => {
    let data = emptyTracker("America/Chicago", now);
    data = run(data, {
      type: "quitAdd",
      input: { name: "Vaping" },
      mode: "automatic",
    });
    const quitId = data.quits![0].id;
    expect(() => run(data, { type: "quitPurge", quitIds: [quitId] })).toThrow(
      "only deleted quits",
    );
    data = run(data, { type: "quitDelete", quitId });
    expect(() => run(data, { type: "quitReset", quitId })).toThrow("Restore");
    // Restoring the same day leaves no gap.
    data = run(data, { type: "quitRestore", quitId });
    expect(data.quits![0].deleted).toEqual([]);
    data = run(data, { type: "quitDelete", quitId });
    const later = new Date("2026-12-24T18:00:00Z");
    data = run(data, { type: "quitRestore", quitId }, later);
    expect(data.quits![0].deleted).toEqual([
      { from: day, until: "2026-12-24" },
    ]);
    data = run(data, { type: "quitDelete", quitId }, later);
    expect(data.quits![0].deleted).toEqual([{ from: day, until: null }]);
    data = run(data, { type: "quitPurge", quitIds: [quitId] }, later);
    expect(data.quits).toEqual([]);
  });

  it("hides and unhides habits and quits and stores separate hiddenPasswordHash", () => {
    const sampleHash = `${"c".repeat(16)}:${"d".repeat(64)}`;
    let data = add(emptyTracker("America/Chicago", now));
    data = add(data, input("Water", 8));
    data = run(data, {
      type: "quitAdd",
      input: { name: "Sugar" },
      mode: "automatic",
    });
    const [read, water] = data.habits.map((habit) => habit.id);
    const quitId = data.quits![0].id;

    data = increment(data, read, 3);
    expect(dayView(data, day).rows.map((r) => r.habit.id)).toEqual([
      read,
      water,
    ]);

    data = applyCommand(
      data,
      { type: "habitHidden", habitId: read, hidden: true, expectedToday: day },
      { now, id },
    );
    expect(data.habits[0].hidden).toBe(true);
    expect(dayView(data, day).rows.map((r) => r.habit.id)).toEqual([water]);
    expect(
      dayView(data, day, { includeHidden: true }).rows.map((r) => r.habit.id),
    ).toEqual([read, water]);

    data = applyCommand(
      data,
      { type: "habitHidden", habitId: read, hidden: false, expectedToday: day },
      { now, id },
    );
    expect(data.habits[0].hidden).toBeUndefined();
    expect(dayView(data, day).rows.map((r) => r.habit.id)).toEqual([
      read,
      water,
    ]);

    data = run(data, { type: "quitHidden", quitId, hidden: true });
    expect(data.quits![0].hidden).toBe(true);
    expect(quitDaySummary(data.quits!, day, day).total).toBe(0);

    data = run(data, { type: "quitHidden", quitId, hidden: false });
    expect(data.quits![0].hidden).toBeUndefined();
    expect(quitDaySummary(data.quits!, day, day).total).toBe(1);

    data = applyCommand(
      data,
      {
        type: "preferences",
        hiddenPasswordHash: sampleHash,
        expectedToday: day,
      },
      { now, id },
    );
    expect(data.preferences?.hiddenPasswordHash).toBe(sampleHash);
    data = applyCommand(
      data,
      { type: "preferences", hiddenPasswordHash: null, expectedToday: day },
      { now, id },
    );
    expect(data.preferences?.hiddenPasswordHash).toBeUndefined();
  });

  it("deletes a past relapse from quit history", () => {
    let data = emptyTracker("America/Chicago", now);
    data = run(data, {
      type: "quitAdd",
      input: { name: "Vaping" },
      mode: "automatic",
    });
    const quitId = data.quits![0].id;
    const dayTwo = new Date("2026-12-22T18:00:00Z");
    const dayThree = new Date("2026-12-24T18:00:00Z");

    data = run(data, { type: "quitReset", quitId }, dayTwo);
    expect(data.quits![0].resets).toHaveLength(1);
    const reset = data.quits![0].resets[0];

    // Past relapses cannot be removed with quitUndoReset, but can be deleted with quitDeleteReset.
    expect(() =>
      run(data, { type: "quitUndoReset", quitId, at: reset.at }, dayThree),
    ).toThrow("Only today's latest slip");

    data = run(
      data,
      { type: "quitDeleteReset", quitId, at: reset.at, date: reset.date },
      dayThree,
    );
    expect(data.quits![0].resets).toEqual([]);

    expect(() =>
      run(
        data,
        { type: "quitDeleteReset", quitId, at: reset.at, date: reset.date },
        dayThree,
      ),
    ).toThrow("no longer exists");
  });

  it("creates, renames, assigns, and deletes folders without deleting items", () => {
    let data = add(emptyTracker("America/Chicago", now));
    data = run(data, {
      type: "quitAdd",
      input: { name: "Coffee" },
      mode: "automatic",
    });
    const habitId = data.habits[0].id;
    const quitId = data.quits![0].id;

    data = run(data, { type: "folderAdd", name: "Morning" });
    expect(data.folders).toHaveLength(1);
    const folderId = data.folders![0].id;

    expect(() => run(data, { type: "folderAdd", name: "morning" })).toThrow(
      "already exists",
    );

    data = run(data, { type: "folderRename", folderId, name: "Health" });
    expect(data.folders![0].name).toBe("Health");

    data = run(data, { type: "habitFolder", habitId, folderId });
    data = run(data, { type: "quitFolder", quitId, folderId });
    expect(data.habits[0].folderId).toBe(folderId);
    expect(data.quits![0].folderId).toBe(folderId);

    data = run(data, { type: "folderDelete", folderId });
    expect(data.folders).toEqual([]);
    expect(data.habits[0].folderId).toBeUndefined();
    expect(data.quits![0].folderId).toBeUndefined();
  });
});

describe("checklist habits", () => {
  const morningId = "00000000-0000-4000-8000-000000000101";
  const eveningId = "00000000-0000-4000-8000-000000000102";
  const lunchId = "00000000-0000-4000-8000-000000000103";

  it("tracks distinct named check-ins with proportional credit and unstarted rules", () => {
    let data = applyCommand(
      emptyTracker("UTC"),
      {
        type: "add",
        input: {
          name: "Brush teeth",
          trackingType: "checklist",
          target: 2,
          unit: "",
          items: [
            { id: morningId, label: "Morning" },
            { id: eveningId, label: "Evening" },
          ],
        },
        expectedToday: day,
      },
      { now, id },
    );
    const habitId = data.habits[0]!.id;
    // Unstarted checklist stays out of the score denominator.
    expect(dayView(data, day).score).toBeNull();

    // Checking Evening only distinguishes Evening from Morning and gives 50%.
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: eveningId,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBe(50);
    expect(dayView(data, day).rows[0]!.entry?.checkedItems).toEqual([
      eveningId,
    ]);

    // Checking Morning completes 2/2 (100%).
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: morningId,
        checked: true,
        expectedVersion: 1,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBe(100);
    expect(dayView(data, day).rows[0]!.entry?.checkedItems).toEqual([
      morningId,
      eveningId,
    ]);

    // Unchecking both returns count to 0 and un-starts the habit again.
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: eveningId,
        checked: false,
        expectedVersion: 2,
        expectedToday: day,
      },
      { now, id },
    );
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: morningId,
        checked: false,
        expectedVersion: 3,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBeNull();
    expect(dayView(data, day).rows[0]!.startedDate).toBeNull();
  });

  it("keeps historical checklist labels immutable when editing from tomorrow or today", () => {
    let data = applyCommand(
      emptyTracker("UTC"),
      {
        type: "add",
        input: {
          name: "Brush teeth",
          trackingType: "checklist",
          target: 2,
          unit: "",
          items: [
            { id: morningId, label: "Morning" },
            { id: eveningId, label: "Evening" },
          ],
        },
        expectedToday: day,
      },
      { now, id },
    );
    const habitId = data.habits[0]!.id;
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: morningId,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id },
    );
    // Editing from tomorrow leaves today's settings and snapshot untouched.
    data = applyCommand(
      data,
      {
        type: "edit",
        habitId,
        input: {
          name: "Brush teeth",
          trackingType: "checklist",
          target: 3,
          unit: "",
          items: [
            { id: morningId, label: "Morning" },
            { id: lunchId, label: "Afternoon" },
            { id: eveningId, label: "Before bed" },
          ],
        },
        startsToday: false,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).rows[0]!.settings.target).toBe(2);
    expect(dayView(data, day).rows[0]!.entry?.itemsSnapshot?.[1].label).toBe(
      "Evening",
    );
    expect(settingsOn(data.habits[0]!, "2026-12-22")!.target).toBe(3);

    // Editing from today preserves matching checked IDs and updates target/snapshot.
    data = applyCommand(
      data,
      {
        type: "edit",
        habitId,
        input: {
          name: "Brush teeth",
          trackingType: "checklist",
          target: 3,
          unit: "",
          items: [
            { id: morningId, label: "Morning" },
            { id: lunchId, label: "Afternoon" },
            { id: eveningId, label: "Before bed" },
          ],
        },
        startsToday: true,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).rows[0]!.count).toBe(1);
    expect(dayView(data, day).rows[0]!.entry?.checkedItems).toEqual([
      morningId,
    ]);
    expect(dayView(data, day).score).toBeCloseTo(33.3333, 3);
    expect(dayView(data, day).rows[0]!.entry?.itemsSnapshot?.[2].label).toBe(
      "Before bed",
    );
  });

  it("rejects checklist mismatches in validation and wrong commands", () => {
    const data = applyCommand(
      emptyTracker("UTC"),
      {
        type: "add",
        input: {
          name: "Vitamins",
          trackingType: "checklist",
          target: 2,
          unit: "",
          items: [
            { id: morningId, label: "Morning" },
            { id: eveningId, label: "Evening" },
          ],
        },
        expectedToday: day,
      },
      { now, id },
    );
    const habitId = data.habits[0]!.id;
    expect(() =>
      applyCommand(
        data,
        { type: "delta", habitId, date: day, delta: 1, expectedToday: day },
        { now, id },
      ),
    ).toThrow("counter");
    expect(() =>
      applyCommand(
        data,
        {
          type: "checkItem",
          habitId,
          date: day,
          itemId: lunchId,
          checked: true,
          expectedVersion: 0,
          expectedToday: day,
        },
        { now, id },
      ),
    ).toThrow("no longer available");
  });
});

describe("interval habits (Option B: due day only)", () => {
  const step1 = "00000000-0000-4000-8000-000000000201";
  const step2 = "00000000-0000-4000-8000-000000000202";

  it("counts every_days interval habits only on due dates and excludes off days", () => {
    let data = applyCommand(
      emptyTracker("UTC"),
      {
        type: "add",
        input: {
          name: "Upload YouTube video",
          trackingType: "interval",
          target: 1,
          unit: "",
          interval: {
            mode: "every_days",
            intervalDays: 3,
            anchorDate: day,
            daysOfWeek: [1, 3, 5],
            goalType: "boolean",
            offDays: "muted",
          },
        },
        expectedToday: day,
      },
      { now, id },
    );
    const habitId = data.habits[0]!.id;
    // Unstarted -> no score yet.
    expect(dayView(data, day).score).toBeNull();
    // Complete on anchor due day.
    data = applyCommand(
      data,
      {
        type: "check",
        habitId,
        date: day,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBe(100);
    // Off day (day + 1): excluded from daily score denominator (Option B).
    const nextDay = "2026-12-22";
    const offView = dayView(data, nextDay);
    expect(offView.score).toBeNull();
    expect(offView.rows[0]?.intervalStatus?.due).toBe(false);
    expect(offView.rows[0]?.intervalStatus?.label).toBe("Due in 2 days");
    // Next due day (day + 3): back in denominator at 0% until checked.
    const dueAgain = dayView(data, "2026-12-24");
    expect(dueAgain.score).toBe(0);
    expect(dueAgain.rows[0]?.intervalStatus?.due).toBe(true);
  });

  it("covers rolling N-day window days after completion and supports checklist & counter inner goals", () => {
    let data = applyCommand(
      emptyTracker("UTC"),
      {
        type: "add",
        input: {
          name: "Publish video",
          trackingType: "interval",
          target: 2,
          unit: "",
          items: [
            { id: step1, label: "Edit" },
            { id: step2, label: "Upload" },
          ],
          interval: {
            mode: "rolling",
            intervalDays: 3,
            anchorDate: day,
            daysOfWeek: [1, 3, 5],
            goalType: "checklist",
            offDays: "hide",
          },
        },
        expectedToday: day,
      },
      { now, id },
    );
    const habitId = data.habits[0]!.id;
    // Partial checklist completion = 50%, does NOT cover next days yet.
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: step1,
        checked: true,
        expectedVersion: 0,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBe(50);
    expect(dayView(data, "2026-12-22").rows[0]?.intervalStatus?.due).toBe(true);

    // Full completion covers the next 2 days (Dec 22 & 23); Dec 24 is due again.
    data = applyCommand(
      data,
      {
        type: "checkItem",
        habitId,
        date: day,
        itemId: step2,
        checked: true,
        expectedVersion: 1,
        expectedToday: day,
      },
      { now, id },
    );
    expect(dayView(data, day).score).toBe(100);
    expect(dayView(data, "2026-12-22").score).toBeNull();
    expect(dayView(data, "2026-12-22").rows[0]?.intervalStatus?.state).toBe(
      "covered",
    );
    expect(dayView(data, "2026-12-23").rows[0]?.intervalStatus?.state).toBe(
      "covered",
    );
    expect(dayView(data, "2026-12-24").score).toBe(0);
    expect(dayView(data, "2026-12-24").rows[0]?.intervalStatus?.due).toBe(true);
  });
});
