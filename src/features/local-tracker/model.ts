import { z } from "zod";
import { localDateAt, nextLocalDate } from "../../domain/dates";
import { dailyProgress, progressFraction } from "../../domain/scoring";
import { isHabitIcon } from "../habit-icons/values";
export { isSingleEmoji } from "../habit-icons/values";

export const BACKUP_LIMIT = 2_000_000;
const date = z.string().refine((value) => {
  try {
    nextLocalDate(value);
    return true;
  } catch {
    return false;
  }
});
export const timeZoneSchema = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
});
const iconSchema = z.string().refine(isHabitIcon);
export const habitInputSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(120),
    icon: iconSchema.optional(),
    trackingType: z.enum(["boolean", "counter"]),
    target: z.number().int().min(1).max(1_000_000),
    unit: z.string().trim().max(40),
  })
  .refine((value) => value.trackingType !== "boolean" || value.target === 1);
const settingsSchema = z
  .strictObject({
    id: z.uuid(),
    from: date,
    until: date.nullable(),
    active: z.boolean(),
    trackingType: z.enum(["boolean", "counter"]),
    target: z.number().int().min(1).max(1_000_000),
    unit: z.string().max(40),
  })
  .refine((value) => value.trackingType !== "boolean" || value.target === 1);
const habitSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  icon: iconSchema.optional(),
  createdAt: z.iso.datetime(),
  settings: z.array(settingsSchema).min(1).max(1000),
});
const progressSchema = z.strictObject({
  habitId: z.uuid(),
  date,
  settingsId: z.uuid(),
  count: z.number().int().nonnegative(),
  targetSnapshot: z.number().int().positive(),
  typeSnapshot: z.enum(["boolean", "counter"]),
  unitSnapshot: z.string().max(40),
  recordedTimeZone: timeZoneSchema,
  version: z.number().int().positive(),
  updatedAt: z.iso.datetime(),
});
export const deleteTimings = ["now", "tomorrow", "ask"] as const;
export type DeleteTiming = (typeof deleteTimings)[number];
const preferencesSchema = z.strictObject({
  /** When Delete/Restore take effect: right away, from tomorrow, or ask each time. */
  deleteTiming: z.enum(deleteTimings),
});
const trackerSchema = z.strictObject({
  format: z.literal("habiting-local"),
  version: z.literal(1),
  timeZone: timeZoneSchema,
  /** When this account's tracker was set up. Older trackers do not have it. */
  createdAt: z.iso.datetime().optional(),
  preferences: preferencesSchema.optional(),
  habits: z.array(habitSchema).max(200),
  progress: z.array(progressSchema).max(20_000),
});
export type TrackerData = z.infer<typeof trackerSchema>;
export type LocalHabit = z.infer<typeof habitSchema>;
export type HabitSettings = z.infer<typeof settingsSchema>;
export type HabitInput = z.infer<typeof habitInputSchema>;
export class TrackerError extends Error {}
type Context = { now: Date; id: () => string };
type Dated = { expectedToday: string };
export type TrackerCommand = Dated &
  (
    | { type: "add"; input: HabitInput }
    | { type: "timezone"; timeZone: string }
    | {
        type: "edit";
        habitId: string;
        input: HabitInput;
        /** Apply type/target/unit changes from today instead of tomorrow. */
        startsToday?: boolean;
      }
    | {
        type: "active";
        habitId: string;
        active: boolean;
        /** Delete or restore from today instead of tomorrow. */
        startsToday?: boolean;
      }
    | { type: "preferences"; deleteTiming: DeleteTiming }
    /** Permanently removes every habit and its history; settings stay. */
    | { type: "clearAll" }
    /** Permanently removes deleted habits and every day they were tracked. */
    | { type: "purge"; habitIds: string[] }
    | { type: "delta"; habitId: string; date: string; delta: 1 | -1 }
    | {
        type: "check";
        habitId: string;
        date: string;
        checked: boolean;
        expectedVersion: number;
      }
  );

export function settingsOn(habit: LocalHabit, day: string) {
  return habit.settings.find(
    (item) => item.from <= day && (!item.until || day < item.until),
  );
}
export function dayView(data: TrackerData, day: string) {
  const rows = data.habits.flatMap((habit) => {
    const settings = settingsOn(habit, day);
    if (!settings?.active) return [];
    const entry = data.progress.find(
      (item) => item.habitId === habit.id && item.date === day,
    );
    const count = entry?.count ?? 0;
    const fraction = progressFraction(
      settings.trackingType === "boolean"
        ? { type: "boolean", count, target: 1 }
        : { type: "counter", count, target: settings.target },
    );
    return [{ habit, settings, entry, count, fraction }];
  });
  const summary = dailyProgress(
    rows.map(({ settings, count }) =>
      settings.trackingType === "boolean"
        ? { type: "boolean" as const, target: 1 as const, count }
        : { type: "counter" as const, target: settings.target, count },
    ),
  );
  return { rows, ...summary };
}
export function emptyTracker(timeZone: string, createdAt?: Date): TrackerData {
  return {
    format: "habiting-local",
    version: 1,
    timeZone: timeZoneSchema.parse(timeZone),
    ...(createdAt ? { createdAt: createdAt.toISOString() } : {}),
    habits: [],
    progress: [],
  };
}

/** When tracking began: the tracker's setup time, or for older trackers their first habit. */
export function trackingSince(data: TrackerData): string | null {
  if (data.createdAt) return data.createdAt;
  const times = data.habits.map((habit) => habit.createdAt).sort();
  return times[0] ?? null;
}

/** Validate imports and stored data without trusting owner-supplied JSON references. */
export function validateTracker(input: unknown): TrackerData {
  const data = trackerSchema.parse(input);
  const habits = new Map<string, LocalHabit>();
  const versionIds = new Set<string>();
  for (const habit of data.habits) {
    if (habits.has(habit.id))
      throw new TrackerError("Duplicate habit in backup.");
    habits.set(habit.id, habit);
    for (const [index, settings] of habit.settings.entries()) {
      const previous = habit.settings[index - 1];
      if (
        versionIds.has(settings.id) ||
        (settings.until && settings.until <= settings.from) ||
        (previous &&
          (previous.until !== settings.from ||
            previous.from >= settings.from)) ||
        (index === habit.settings.length - 1 && settings.until !== null)
      ) {
        throw new TrackerError("Invalid settings history in backup.");
      }
      versionIds.add(settings.id);
    }
  }
  const days = new Set<string>();
  for (const entry of data.progress) {
    const habit = habits.get(entry.habitId);
    const settings = habit && settingsOn(habit, entry.date);
    const key = `${entry.habitId}:${entry.date}`;
    if (
      days.has(key) ||
      !settings?.active ||
      settings.id !== entry.settingsId ||
      settings.target !== entry.targetSnapshot ||
      settings.trackingType !== entry.typeSnapshot ||
      settings.unit !== entry.unitSnapshot ||
      entry.count > settings.target
    ) {
      throw new TrackerError("Invalid daily progress in backup.");
    }
    days.add(key);
  }
  return data;
}
export function parseBackup(raw: string) {
  if (new TextEncoder().encode(raw).length > BACKUP_LIMIT)
    throw new TrackerError("Backup is too large (maximum 2 MB).");
  return validateTracker(JSON.parse(raw));
}
/**
 * The downloadable backup: indented so it reads well in an editor. Falls back
 * to the compact form if indentation would push it past the import limit.
 */
export function formatBackup(data: TrackerData) {
  const compact = serializeTracker(data);
  const pretty = `${JSON.stringify(JSON.parse(compact), null, 2)}\n`;
  return new TextEncoder().encode(pretty).length <= BACKUP_LIMIT
    ? pretty
    : compact;
}
export function serializeTracker(data: TrackerData) {
  const raw = JSON.stringify(validateTracker(data));
  if (new TextEncoder().encode(raw).length > BACKUP_LIMIT)
    throw new TrackerError(
      "Storage limit reached. Save a backup before continuing.",
    );
  return raw;
}
export function shiftDate(day: string, delta: number) {
  // Arithmetic on a UTC representation of a calendar label, never elapsed local hours.
  nextLocalDate(day);
  const value = new Date(`${day}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + delta);
  return value.toISOString().slice(0, 10);
}

function schedule(
  habit: LocalHabit,
  data: TrackerData,
  tomorrow: string,
  next: Omit<HabitSettings, "id" | "from" | "until">,
  id: () => string,
) {
  const future = habit.settings.filter((item) => item.from >= tomorrow);
  if (
    future.some(
      (item) =>
        item.from > tomorrow ||
        data.progress.some((row) => row.settingsId === item.id),
    )
  ) {
    throw new TrackerError(
      "The device date revisited saved history. Check your clock before changing settings.",
    );
  }
  const past = habit.settings
    .filter((item) => item.from < tomorrow)
    .map((item) => ({ ...item }));
  const current = past.at(-1)!;
  const same =
    current.active === next.active &&
    current.trackingType === next.trackingType &&
    current.target === next.target &&
    current.unit === next.unit;
  current.until = same ? null : tomorrow;
  habit.settings = same
    ? past
    : [...past, { ...next, id: id(), from: tomorrow, until: null }];
}

/**
 * Applies new type/target/unit settings from today. Earlier days keep their
 * settings; today's progress carries over to the new goal, capped at it
 * (a checked box counts as 1). Any change already scheduled for tomorrow is
 * replaced by this one.
 */
function restartToday(
  habit: LocalHabit,
  data: TrackerData,
  today: string,
  settings: Omit<HabitSettings, "id" | "from" | "until">,
  context: Context,
) {
  const removed = new Set(
    habit.settings.filter((item) => item.from >= today).map((item) => item.id),
  );
  const past = habit.settings
    .filter((item) => item.from < today)
    .map((item) => ({ ...item }));
  if (past.length) past.at(-1)!.until = today;
  const next: HabitSettings = {
    ...settings,
    id: context.id(),
    from: today,
    until: null,
  };
  habit.settings = [...past, next];
  // A habit deleted from today has no day to record: today's progress for it goes.
  if (!next.active)
    data.progress = data.progress.filter(
      (row) => row.habitId !== habit.id || row.date < today,
    );
  for (const row of data.progress) {
    if (row.habitId !== habit.id) continue;
    if (row.date < today) {
      if (!removed.has(row.settingsId)) continue;
      throw new TrackerError(
        "The device date revisited saved history. Check your clock before changing settings.",
      );
    }
    row.settingsId = next.id;
    row.count = Math.min(row.count, next.target);
    row.targetSnapshot = next.target;
    row.typeSnapshot = next.trackingType;
    row.unitSnapshot = next.unit;
    row.version += 1;
    row.updatedAt = context.now.toISOString();
  }
}

/** Local commands use the confirmed zone and re-check the calendar day before every write. */
export function applyCommand(
  source: TrackerData,
  command: TrackerCommand,
  context: Context,
): TrackerData {
  const data = structuredClone(source);
  const today = localDateAt(context.now, data.timeZone);
  if (command.expectedToday !== today)
    throw new TrackerError(
      "A new day has started. Review the date and try again.",
    );
  if (command.type === "clearAll") {
    data.habits = [];
    data.progress = [];
    return validateTracker(data);
  }
  if (command.type === "purge") {
    const ids = new Set(command.habitIds);
    for (const habitId of ids) {
      const habit = data.habits.find((item) => item.id === habitId);
      if (!habit) throw new TrackerError("That habit no longer exists.");
      if (settingsOn(habit, today)?.active !== false)
        throw new TrackerError(
          "Delete this habit first; only deleted habits can be removed forever.",
        );
    }
    data.habits = data.habits.filter((habit) => !ids.has(habit.id));
    data.progress = data.progress.filter((row) => !ids.has(row.habitId));
    return validateTracker(data);
  }
  if (command.type === "preferences") {
    data.preferences = preferencesSchema.parse({
      deleteTiming: command.deleteTiming,
    });
    return validateTracker(data);
  }
  if (command.type === "timezone") {
    // Applies from now on: existing dated records keep their calendar dates,
    // settings intervals and recordedTimeZone snapshots.
    data.timeZone = timeZoneSchema.parse(command.timeZone);
    return validateTracker(data);
  }
  if (command.type === "add") {
    const input = habitInputSchema.parse(command.input);
    data.habits.push({
      id: context.id(),
      name: input.name,
      ...(input.icon ? { icon: input.icon } : {}),
      createdAt: context.now.toISOString(),
      settings: [
        {
          id: context.id(),
          from: today,
          until: null,
          active: true,
          trackingType: input.trackingType,
          target: input.target,
          unit: input.unit,
        },
      ],
    });
    return validateTracker(data);
  }
  const habit = data.habits.find((item) => item.id === command.habitId);
  if (!habit) throw new TrackerError("This habit is no longer available.");
  if (command.type === "edit" || command.type === "active") {
    const tomorrow = nextLocalDate(today);
    const baseline = settingsOn(habit, tomorrow)!;
    const next = {
      active: baseline.active,
      trackingType: baseline.trackingType,
      target: baseline.target,
      unit: baseline.unit,
    };
    if (command.type === "edit") {
      const input = habitInputSchema.parse(command.input);
      habit.name = input.name;
      // Like the name, the icon is a label rather than a dated setting, so it changes now.
      if (input.icon) habit.icon = input.icon;
      else delete habit.icon;
      const current = settingsOn(habit, today);
      if (
        command.startsToday &&
        current?.active &&
        (current.trackingType !== input.trackingType ||
          current.target !== input.target ||
          current.unit !== input.unit)
      ) {
        restartToday(
          habit,
          data,
          today,
          {
            active: true,
            trackingType: input.trackingType,
            target: input.target,
            unit: input.unit,
          },
          context,
        );
        if (!baseline.active)
          schedule(
            habit,
            data,
            tomorrow,
            {
              active: false,
              trackingType: input.trackingType,
              target: input.target,
              unit: input.unit,
            },
            context.id,
          );
        return validateTracker(data);
      }
      Object.assign(next, {
        trackingType: input.trackingType,
        target: input.target,
        unit: input.unit,
      });
    } else if (
      command.startsToday &&
      settingsOn(habit, today)?.active !== command.active
    ) {
      restartToday(
        habit,
        data,
        today,
        {
          active: command.active,
          trackingType: baseline.trackingType,
          target: baseline.target,
          unit: baseline.unit,
        },
        context,
      );
      return validateTracker(data);
    } else next.active = command.active;
    schedule(habit, data, tomorrow, next, context.id);
    return validateTracker(data);
  }
  const settings = settingsOn(habit, command.date);
  if (command.date > today || !settings?.active)
    throw new TrackerError("Choose an eligible date through today.");
  const previous = data.progress.find(
    (item) => item.habitId === habit.id && item.date === command.date,
  );
  let count: number;
  if (command.type === "delta") {
    if (settings.trackingType !== "counter")
      throw new TrackerError("This habit uses a checkbox.");
    count = Math.min(
      settings.target,
      Math.max(0, (previous?.count ?? 0) + command.delta),
    );
  } else {
    if (settings.trackingType !== "boolean")
      throw new TrackerError("This habit uses a counter.");
    if ((previous?.version ?? 0) !== command.expectedVersion)
      throw new TrackerError(
        "Another tab changed this habit. Check the latest value and try again.",
      );
    count = command.checked ? 1 : 0;
  }
  const row = {
    habitId: habit.id,
    date: command.date,
    settingsId: settings.id,
    count,
    targetSnapshot: settings.target,
    typeSnapshot: settings.trackingType,
    unitSnapshot: settings.unit,
    recordedTimeZone: previous?.recordedTimeZone ?? data.timeZone,
    version: (previous?.version ?? 0) + 1,
    updatedAt: context.now.toISOString(),
  };
  data.progress = data.progress.filter(
    (item) => !(item.habitId === habit.id && item.date === command.date),
  );
  data.progress.push(row);
  return validateTracker(data);
}
