import { z } from "zod";
import { localDateAt, nextLocalDate } from "../../domain/dates";
import { dailyProgress, progressFraction } from "../../domain/scoring";
import { isHabitIcon } from "../habit-icons/values";
import { hiddenPasswordHashSchema, pinHashSchema } from "./pin";
import {
  intervalConfigEqual,
  intervalConfigSchema,
  intervalStatusOn,
  type IntervalConfig,
  type IntervalStatus,
} from "./interval";
import {
  isQuitDeleted,
  relapseError,
  quitInputSchema,
  quitIsConsistent,
  quitSchema,
  type QuitInput,
  type QuitMode,
} from "../quit/model";
import {
  yearlyGoalInputSchema,
  yearlyGoalSchema,
  type YearlyGoalInput,
} from "../yearly/model";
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
export const reminderTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const checklistItemSchema = z.strictObject({
  id: z.uuid(),
  label: z.string().trim().min(1).max(60),
  reminderTime: reminderTimeSchema.optional(),
});
export type ChecklistItem = z.infer<typeof checklistItemSchema>;
export const timerDisplays = ["countdown", "stopwatch", "clock"] as const;
export type TimerDisplay = (typeof timerDisplays)[number];
export const timerConfigSchema = z.strictObject({
  display: z.enum(timerDisplays),
  focusLock: z.boolean(),
  holdToExitSeconds: z.number().int().min(3).max(60),
  pauseOnHidden: z.boolean(),
  keepLockPastGoal: z.boolean(),
});
export type TimerConfig = z.infer<typeof timerConfigSchema>;
export const DEFAULT_TIMER_CONFIG: TimerConfig = {
  display: "countdown",
  focusLock: true,
  holdToExitSeconds: 15,
  pauseOnHidden: false,
  keepLockPastGoal: false,
};
export function timerConfigEqual(a?: TimerConfig, b?: TimerConfig) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.display === b.display &&
    a.focusLock === b.focusLock &&
    a.holdToExitSeconds === b.holdToExitSeconds &&
    a.pauseOnHidden === b.pauseOnHidden &&
    a.keepLockPastGoal === b.keepLockPastGoal
  );
}
export type TrackingType =
  "boolean" | "counter" | "checklist" | "timer" | "interval";

export function effectiveTrackingType(settings: {
  trackingType: TrackingType;
  interval?: IntervalConfig;
}): "boolean" | "counter" | "checklist" | "timer" {
  return settings.trackingType === "interval"
    ? (settings.interval?.goalType ?? "boolean")
    : settings.trackingType;
}

function hasUniqueChecklistIds(items: readonly ChecklistItem[]) {
  return new Set(items.map((item) => item.id)).size === items.length;
}
function validHabitShape(value: {
  trackingType: TrackingType;
  target: number;
  items?: ChecklistItem[];
  timer?: TimerConfig;
  interval?: IntervalConfig;
}) {
  if (value.trackingType === "interval") {
    if (!value.interval || value.timer !== undefined) return false;
    if (value.interval.goalType === "boolean")
      return value.target === 1 && value.items === undefined;
    if (value.interval.goalType === "counter")
      return value.items === undefined && value.target >= 1;
    return (
      Array.isArray(value.items) &&
      value.items.length >= 1 &&
      value.items.length <= 20 &&
      value.target === value.items.length &&
      hasUniqueChecklistIds(value.items)
    );
  }
  if (value.interval !== undefined) return false;
  if (value.trackingType === "boolean")
    return (
      value.target === 1 &&
      value.items === undefined &&
      value.timer === undefined
    );
  if (value.trackingType === "counter")
    return value.items === undefined && value.timer === undefined;
  if (value.trackingType === "timer")
    return (
      value.items === undefined &&
      value.target >= 1 &&
      value.target <= 86_400 &&
      value.timer !== undefined
    );
  return (
    value.timer === undefined &&
    Array.isArray(value.items) &&
    value.items.length >= 1 &&
    value.items.length <= 20 &&
    value.target === value.items.length &&
    hasUniqueChecklistIds(value.items)
  );
}
export function checklistItemsEqual(
  a?: readonly ChecklistItem[],
  b?: readonly ChecklistItem[],
) {
  if (!a && !b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every(
    (item, i) =>
      item.id === b[i].id &&
      item.label === b[i].label &&
      (item.reminderTime ?? undefined) === (b[i].reminderTime ?? undefined),
  );
}

export const habitInputSchema = z
  .strictObject({
    name: z.string().trim().min(1).max(120),
    icon: iconSchema.optional(),
    trackingType: z.enum([
      "boolean",
      "counter",
      "checklist",
      "timer",
      "interval",
    ]),
    target: z.number().int().min(1).max(1_000_000),
    unit: z.string().trim().max(40),
    reminderTime: reminderTimeSchema.optional(),
    items: z.array(checklistItemSchema).min(1).max(20).optional(),
    timer: timerConfigSchema.optional(),
    interval: intervalConfigSchema.optional(),
  })
  .refine(validHabitShape);
const settingsSchema = z
  .strictObject({
    id: z.uuid(),
    from: date,
    until: date.nullable(),
    active: z.boolean(),
    trackingType: z.enum([
      "boolean",
      "counter",
      "checklist",
      "timer",
      "interval",
    ]),
    target: z.number().int().min(1).max(1_000_000),
    unit: z.string().max(40),
    reminderTime: reminderTimeSchema.optional(),
    items: z.array(checklistItemSchema).min(1).max(20).optional(),
    timer: timerConfigSchema.optional(),
    interval: intervalConfigSchema.optional(),
  })
  .refine(validHabitShape);
const folderSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(60),
  createdAt: z.iso.datetime(),
});
export type Folder = z.infer<typeof folderSchema>;
const habitSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(120),
  icon: iconSchema.optional(),
  hidden: z.boolean().optional(),
  folderId: z.uuid().optional(),
  createdAt: z.iso.datetime(),
  settings: z.array(settingsSchema).min(1).max(1000),
});
const progressSchema = z.strictObject({
  habitId: z.uuid(),
  date,
  settingsId: z.uuid(),
  count: z.number().int().nonnegative(),
  targetSnapshot: z.number().int().positive(),
  typeSnapshot: z.enum([
    "boolean",
    "counter",
    "checklist",
    "timer",
    "interval",
  ]),
  unitSnapshot: z.string().max(40),
  checkedItems: z.array(z.uuid()).max(20).optional(),
  itemsSnapshot: z.array(checklistItemSchema).min(1).max(20).optional(),
  recordedTimeZone: timeZoneSchema,
  version: z.number().int().positive(),
  updatedAt: z.iso.datetime(),
});
export const deleteTimings = ["now", "tomorrow", "ask"] as const;
export type DeleteTiming = (typeof deleteTimings)[number];
export const sortFields = ["custom", "start", "progress", "name"] as const;
export type SortField = (typeof sortFields)[number];
export const sortOrders = ["asc", "desc"] as const;
export type SortOrder = (typeof sortOrders)[number];
export const sortPreferenceSchema = z.strictObject({
  by: z.enum(sortFields),
  order: z.enum(sortOrders),
});
export type SortPreference = z.infer<typeof sortPreferenceSchema>;
export const habitViews = ["list", "gallery"] as const;
export type HabitView = (typeof habitViews)[number];
export const quitViews = ["list", "gallery"] as const;
export type QuitView = (typeof quitViews)[number];
export const quitIndicators = ["ring", "border", "tank"] as const;
export type QuitIndicator = (typeof quitIndicators)[number];
export const habitRingColorModes = ["theme", "classic"] as const;
export type HabitRingColorMode = (typeof habitRingColorModes)[number];
export const hiddenDecoyModes = ["off", "specific", "any-wrong"] as const;
export type HiddenDecoyMode = (typeof hiddenDecoyModes)[number];
export const hiddenDecoyContents = ["empty", "sample"] as const;
export type HiddenDecoyContent = (typeof hiddenDecoyContents)[number];
const preferencesSchema = z.strictObject({
  /** When Delete/Restore take effect: right away, from tomorrow, or ask each time. */
  deleteTiming: z.enum(deleteTimings).optional(),
  habitSort: sortPreferenceSchema.optional(),
  habitView: z.enum(habitViews).optional(),
  quitSort: sortPreferenceSchema.optional(),
  quitView: z.enum(quitViews).optional(),
  quitIndicator: z.enum(quitIndicators).optional(),
  habitRingColors: z.enum(habitRingColorModes).optional(),
  moveCompletedToBottom: z.boolean().optional(),
  confirmQuitReset: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
  showWhatsNew: z.boolean().optional(),
  showYearlyTab: z.boolean().optional(),
  blurOnTabOut: z.boolean().optional(),
  pinHash: pinHashSchema.optional(),
  hiddenPasswordHash: hiddenPasswordHashSchema.nullable().optional(),
  hiddenDecoyMode: z.enum(hiddenDecoyModes).optional(),
  hiddenDecoyPinHash: pinHashSchema.nullable().optional(),
  hiddenDecoyContent: z.enum(hiddenDecoyContents).optional(),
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
  /** Behaviors being quit (MVP-11). Older trackers do not have it. */
  quits: z.array(quitSchema).max(200).optional(),
  /** Optional annual target goals (e.g. "Read 20 books in 2026"). */
  yearlyGoals: z.array(yearlyGoalSchema).max(200).optional(),
  /** Optional user-created folders for organizing habits and quits. */
  folders: z.array(folderSchema).max(50).optional(),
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
    | {
        type: "preferences";
        deleteTiming?: DeleteTiming;
        habitView?: HabitView;
        quitView?: QuitView;
        quitIndicator?: QuitIndicator;
        habitRingColors?: HabitRingColorMode;
        moveCompletedToBottom?: boolean;
        confirmQuitReset?: boolean;
        notificationsEnabled?: boolean;
        showWhatsNew?: boolean;
        showYearlyTab?: boolean;
        blurOnTabOut?: boolean;
        pinHash?: string | null;
        hiddenPasswordHash?: string | null;
        hiddenDecoyMode?: HiddenDecoyMode;
        hiddenDecoyPinHash?: string | null;
        hiddenDecoyContent?: HiddenDecoyContent;
      }
    | { type: "yearlyAdd"; input: YearlyGoalInput }
    | { type: "yearlyEdit"; goalId: string; input: YearlyGoalInput }
    | { type: "yearlyDelta"; goalId: string; delta: 1 | -1 }
    | { type: "yearlySetCount"; goalId: string; count: number }
    | { type: "yearlyDelete"; goalId: string }
    | { type: "habitHidden"; habitId: string; hidden: boolean }
    | { type: "quitHidden"; quitId: string; hidden: boolean }
    | { type: "folderAdd"; name: string }
    | { type: "folderRename"; folderId: string; name: string }
    | { type: "folderDelete"; folderId: string }
    | { type: "habitFolder"; habitId: string; folderId: string | null }
    | { type: "quitFolder"; quitId: string; folderId: string | null }
    | { type: "sort"; target: "habits" | "quits"; sort: SortPreference }
    | { type: "reorder"; target: "habits" | "quits"; ids: string[] }
    /** Permanently removes every habit and its history; settings stay. */
    | { type: "clearAll" }
    /** Permanently removes deleted habits and every day they were tracked. */
    | { type: "purge"; habitIds: string[] }
    | { type: "delta"; habitId: string; date: string; delta: 1 | -1 }
    | {
        type: "quitAdd";
        input: QuitInput;
        mode: QuitMode;
        /** Backdated start for automatic quits; defaults to now. */
        startedAt?: string;
      }
    | { type: "quitEdit"; quitId: string; input: QuitInput }
    /** Log a slip: the current run ends and a new one starts now. */
    | { type: "quitReset"; quitId: string; at?: string }
    /** Correct an accidental slip logged today. */
    | { type: "quitUndoReset"; quitId: string; at: string }
    /** Remove any logged relapse/slip from history. */
    | { type: "quitDeleteReset"; quitId: string; at: string; date: string }
    | { type: "quitCheckin"; quitId: string; date: string; checked: boolean }
    | { type: "quitDelete"; quitId: string }
    | { type: "quitRestore"; quitId: string }
    | { type: "quitPurge"; quitIds: string[] }
    | {
        type: "check";
        habitId: string;
        date: string;
        checked: boolean;
        expectedVersion: number;
      }
    | {
        type: "checkItem";
        habitId: string;
        date: string;
        itemId: string;
        checked: boolean;
        expectedVersion: number;
      }
    | {
        type: "setSeconds";
        habitId: string;
        date: string;
        seconds: number;
      }
  );

export function settingsOn(habit: LocalHabit, day: string) {
  return habit.settings.find(
    (item) => item.from <= day && (!item.until || day < item.until),
  );
}
/** Earliest local calendar date where a habit has progress > 0, or null if never started. */
export function habitStartedDate(
  habitId: string,
  progress: TrackerData["progress"],
): string | null {
  let earliest: string | null = null;
  for (const entry of progress) {
    if (entry.habitId !== habitId || entry.count <= 0) continue;
    if (earliest === null || entry.date < earliest) earliest = entry.date;
  }
  return earliest;
}

export function dayView(
  data: TrackerData,
  day: string,
  options?: { includeHidden?: boolean },
) {
  const rows = data.habits.flatMap((habit) => {
    if (!options?.includeHidden && habit.hidden) return [];
    const settings = settingsOn(habit, day);
    if (!settings?.active) return [];
    const entry = data.progress.find(
      (item) => item.habitId === habit.id && item.date === day,
    );
    const count = entry?.count ?? 0;
    const goal = effectiveTrackingType(settings);
    const fraction = progressFraction(
      settings.trackingType === "interval"
        ? { type: "interval", count, target: settings.target }
        : goal === "boolean"
          ? { type: "boolean", count, target: 1 }
          : goal === "checklist"
            ? { type: "checklist", count, target: settings.target }
            : goal === "timer"
              ? { type: "timer", count, target: settings.target }
              : { type: "counter", count, target: settings.target },
    );
    const startedDate = habitStartedDate(habit.id, data.progress);
    let intervalStatus: IntervalStatus | null = null;
    if (settings.trackingType === "interval" && settings.interval) {
      const completedPriorDates = data.progress
        .filter(
          (item) =>
            item.habitId === habit.id &&
            item.date < day &&
            item.count >= item.targetSnapshot,
        )
        .map((item) => item.date);
      intervalStatus = intervalStatusOn(
        settings.interval,
        day,
        completedPriorDates,
      );
    }
    return [
      { habit, settings, entry, count, fraction, startedDate, intervalStatus },
    ];
  });
  // Unstarted habits stay out of the denominator; interval habits use Option B (due day only).
  const eligibleRows = rows.filter(
    ({ startedDate, intervalStatus }) =>
      startedDate !== null &&
      day >= startedDate &&
      (intervalStatus === null || intervalStatus.due),
  );
  const summary = dailyProgress(
    eligibleRows.map(({ settings, count }) =>
      settings.trackingType === "interval"
        ? { type: "interval" as const, target: settings.target, count }
        : settings.trackingType === "boolean"
          ? { type: "boolean" as const, target: 1 as const, count }
          : settings.trackingType === "checklist"
            ? { type: "checklist" as const, target: settings.target, count }
            : settings.trackingType === "timer"
              ? { type: "timer" as const, target: settings.target, count }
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
  const folderIds = new Set<string>();
  for (const folder of data.folders ?? []) {
    if (folderIds.has(folder.id))
      throw new TrackerError("Duplicate folder in backup.");
    folderIds.add(folder.id);
  }
  const quitIds = new Set<string>();
  for (const quit of data.quits ?? []) {
    if (quitIds.has(quit.id) || !quitIsConsistent(quit))
      throw new TrackerError("Invalid quit history in backup.");
    quitIds.add(quit.id);
  }
  const yearlyIds = new Set<string>();
  for (const goal of data.yearlyGoals ?? []) {
    if (yearlyIds.has(goal.id))
      throw new TrackerError("Duplicate yearly goal in backup.");
    yearlyIds.add(goal.id);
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
    if (effectiveTrackingType(settings) === "checklist") {
      const validIds = new Set((settings.items ?? []).map((item) => item.id));
      const checked = entry.checkedItems;
      if (
        !Array.isArray(checked) ||
        new Set(checked).size !== checked.length ||
        checked.length !== entry.count ||
        checked.some((itemId) => !validIds.has(itemId))
      ) {
        throw new TrackerError("Invalid checklist progress in backup.");
      }
      if (
        entry.itemsSnapshot !== undefined &&
        !checklistItemsEqual(entry.itemsSnapshot, settings.items)
      ) {
        throw new TrackerError("Invalid checklist snapshot in backup.");
      }
    } else if (
      entry.checkedItems !== undefined ||
      entry.itemsSnapshot !== undefined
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
    current.unit === next.unit &&
    (current.reminderTime ?? undefined) === (next.reminderTime ?? undefined) &&
    checklistItemsEqual(current.items, next.items) &&
    timerConfigEqual(current.timer, next.timer) &&
    intervalConfigEqual(current.interval, next.interval);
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
    row.targetSnapshot = next.target;
    row.typeSnapshot = next.trackingType;
    row.unitSnapshot = next.unit;
    if (effectiveTrackingType(next) === "checklist") {
      const validIds = new Set((next.items ?? []).map((item) => item.id));
      const kept = (row.checkedItems ?? []).filter((itemId) =>
        validIds.has(itemId),
      );
      row.checkedItems = kept;
      row.itemsSnapshot = (next.items ?? []).map((item) => ({ ...item }));
      row.count = kept.length;
    } else {
      delete row.checkedItems;
      delete row.itemsSnapshot;
      row.count = Math.min(row.count, next.target);
    }
    row.version += 1;
    row.updatedAt = context.now.toISOString();
  }
}

export const deletionExpiry = (from: string) => shiftDate(from, 30);

/** Return the original document when no cleanup write is necessary. */
export function purgeExpired(data: TrackerData, now: Date): TrackerData {
  const today = localDateAt(now, data.timeZone);
  const expired = new Set<string>();
  for (const habit of data.habits) {
    const current = settingsOn(habit, today);
    if (
      current &&
      !current.active &&
      current.until === null &&
      deletionExpiry(current.from) <= today
    )
      expired.add(habit.id);
  }
  const quits = data.quits?.filter((quit) => {
    const period = quit.deleted.at(-1);
    return (
      !period || period.until !== null || deletionExpiry(period.from) > today
    );
  });
  if (!expired.size && quits?.length === data.quits?.length) return data;
  return {
    ...data,
    habits: data.habits.filter((h) => !expired.has(h.id)),
    progress: data.progress.filter((entry) => !expired.has(entry.habitId)),
    ...(quits ? { quits } : {}),
  };
}

/** Local commands use the confirmed zone and re-check the calendar day before every write. */
export function applyCommand(
  source: TrackerData,
  command: TrackerCommand,
  context: Context,
): TrackerData {
  const data = structuredClone(purgeExpired(source, context.now));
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
  if (isQuitCommand(command)) {
    data.quits = applyQuitCommand(
      data.quits ?? [],
      command,
      today,
      data.timeZone,
      context,
      data.folders ?? [],
    );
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
    const nextPreferences = {
      ...data.preferences,
      ...(command.deleteTiming !== undefined
        ? { deleteTiming: command.deleteTiming }
        : {}),
      ...(command.habitView !== undefined
        ? { habitView: command.habitView }
        : {}),
      ...(command.quitView !== undefined ? { quitView: command.quitView } : {}),
      ...(command.quitIndicator !== undefined
        ? { quitIndicator: command.quitIndicator }
        : {}),
      ...(command.habitRingColors !== undefined
        ? { habitRingColors: command.habitRingColors }
        : {}),
      ...(command.moveCompletedToBottom !== undefined
        ? { moveCompletedToBottom: command.moveCompletedToBottom }
        : {}),
      ...(command.confirmQuitReset !== undefined
        ? { confirmQuitReset: command.confirmQuitReset }
        : {}),
      ...(command.notificationsEnabled !== undefined
        ? { notificationsEnabled: command.notificationsEnabled }
        : {}),
      ...(command.showWhatsNew !== undefined
        ? { showWhatsNew: command.showWhatsNew }
        : {}),
      ...(command.showYearlyTab !== undefined
        ? { showYearlyTab: command.showYearlyTab }
        : {}),
      ...(command.blurOnTabOut !== undefined
        ? { blurOnTabOut: command.blurOnTabOut }
        : {}),
      ...(typeof command.pinHash === "string"
        ? { pinHash: command.pinHash }
        : {}),
      ...(typeof command.hiddenPasswordHash === "string"
        ? { hiddenPasswordHash: command.hiddenPasswordHash }
        : {}),
      ...(command.hiddenDecoyMode !== undefined
        ? { hiddenDecoyMode: command.hiddenDecoyMode }
        : {}),
      ...(typeof command.hiddenDecoyPinHash === "string"
        ? { hiddenDecoyPinHash: command.hiddenDecoyPinHash }
        : {}),
      ...(command.hiddenDecoyContent !== undefined
        ? { hiddenDecoyContent: command.hiddenDecoyContent }
        : {}),
    };
    // Older trackers used the app PIN for both locks. Preserve that credential
    // on app PIN changes. Explicit null means hidden items have no PIN.
    if (
      command.pinHash !== undefined &&
      nextPreferences.hiddenPasswordHash === undefined
    )
      nextPreferences.hiddenPasswordHash = data.preferences?.pinHash ?? null;
    if (command.pinHash === null) {
      delete nextPreferences.pinHash;
    }
    if (command.hiddenDecoyPinHash === null) {
      delete nextPreferences.hiddenDecoyPinHash;
    }
    if (command.hiddenPasswordHash === null) {
      nextPreferences.hiddenDecoyMode = "off";
      delete nextPreferences.hiddenDecoyPinHash;
      nextPreferences.hiddenPasswordHash = null;
    }
    if (!nextPreferences.pinHash && nextPreferences.hiddenPasswordHash === null)
      delete nextPreferences.hiddenPasswordHash;
    data.preferences = preferencesSchema.parse(nextPreferences);
    return validateTracker(data);
  }
  if (command.type === "yearlyAdd") {
    const input = yearlyGoalInputSchema.parse(command.input);
    const goals = data.yearlyGoals ?? [];
    if (goals.length >= 200)
      throw new TrackerError("You can save up to 200 yearly goals.");
    const stamp = context.now.toISOString();
    data.yearlyGoals = [
      ...goals,
      {
        id: context.id(),
        name: input.name,
        ...(input.icon ? { icon: input.icon } : {}),
        year: input.year,
        target: input.target,
        unit: input.unit,
        count: input.count,
        ...(input.notes ? { notes: input.notes } : {}),
        createdAt: stamp,
        updatedAt: stamp,
      },
    ];
    return validateTracker(data);
  }
  if (command.type === "yearlyEdit") {
    const input = yearlyGoalInputSchema.parse(command.input);
    const goal = (data.yearlyGoals ?? []).find(
      (item) => item.id === command.goalId,
    );
    if (!goal) throw new TrackerError("That yearly goal no longer exists.");
    goal.name = input.name;
    if (input.icon) goal.icon = input.icon;
    else delete goal.icon;
    goal.year = input.year;
    goal.target = input.target;
    goal.unit = input.unit;
    goal.count = input.count;
    if (input.notes) goal.notes = input.notes;
    else delete goal.notes;
    goal.updatedAt = context.now.toISOString();
    return validateTracker(data);
  }
  if (command.type === "yearlyDelta") {
    const goal = (data.yearlyGoals ?? []).find(
      (item) => item.id === command.goalId,
    );
    if (!goal) throw new TrackerError("That yearly goal no longer exists.");
    const next = goal.count + command.delta;
    if (next < 0 || next > 1_000_000) return validateTracker(data);
    goal.count = next;
    goal.updatedAt = context.now.toISOString();
    return validateTracker(data);
  }
  if (command.type === "yearlySetCount") {
    const goal = (data.yearlyGoals ?? []).find(
      (item) => item.id === command.goalId,
    );
    if (!goal) throw new TrackerError("That yearly goal no longer exists.");
    goal.count = z
      .number()
      .int()
      .nonnegative()
      .max(1_000_000)
      .parse(command.count);
    goal.updatedAt = context.now.toISOString();
    return validateTracker(data);
  }
  if (command.type === "yearlyDelete") {
    const goals = data.yearlyGoals ?? [];
    if (!goals.some((item) => item.id === command.goalId))
      throw new TrackerError("That yearly goal no longer exists.");
    data.yearlyGoals = goals.filter((item) => item.id !== command.goalId);
    return validateTracker(data);
  }
  if (command.type === "habitHidden") {
    const habit = data.habits.find((item) => item.id === command.habitId);
    if (!habit) throw new TrackerError("That habit no longer exists.");
    if (command.hidden) habit.hidden = true;
    else delete habit.hidden;
    return validateTracker(data);
  }
  if (command.type === "folderAdd") {
    const folders = [...(data.folders ?? [])];
    if (folders.length >= 50)
      throw new TrackerError("You can create up to 50 folders.");
    const name = z.string().trim().min(1).max(60).parse(command.name);
    if (folders.some((f) => f.name.toLowerCase() === name.toLowerCase()))
      throw new TrackerError("A folder with that name already exists.");
    folders.push({
      id: context.id(),
      name,
      createdAt: context.now.toISOString(),
    });
    data.folders = folders;
    return validateTracker(data);
  }
  if (command.type === "folderRename") {
    const folders = [...(data.folders ?? [])];
    const folder = folders.find((f) => f.id === command.folderId);
    if (!folder) throw new TrackerError("That folder no longer exists.");
    const name = z.string().trim().min(1).max(60).parse(command.name);
    if (
      folders.some(
        (f) =>
          f.id !== folder.id && f.name.toLowerCase() === name.toLowerCase(),
      )
    )
      throw new TrackerError("A folder with that name already exists.");
    folder.name = name;
    data.folders = folders;
    return validateTracker(data);
  }
  if (command.type === "folderDelete") {
    const folders = (data.folders ?? []).filter(
      (f) => f.id !== command.folderId,
    );
    if (folders.length === (data.folders ?? []).length)
      throw new TrackerError("That folder no longer exists.");
    data.folders = folders;
    for (const habit of data.habits) {
      if (habit.folderId === command.folderId) delete habit.folderId;
    }
    for (const quit of data.quits ?? []) {
      if (quit.folderId === command.folderId) delete quit.folderId;
    }
    return validateTracker(data);
  }
  if (command.type === "habitFolder") {
    const habit = data.habits.find((item) => item.id === command.habitId);
    if (!habit) throw new TrackerError("That habit no longer exists.");
    if (command.folderId === null) {
      delete habit.folderId;
    } else {
      const exists = (data.folders ?? []).some(
        (f) => f.id === command.folderId,
      );
      if (!exists) throw new TrackerError("That folder no longer exists.");
      habit.folderId = command.folderId;
    }
    return validateTracker(data);
  }
  if (command.type === "sort") {
    const sort = sortPreferenceSchema.parse(command.sort);
    data.preferences = preferencesSchema.parse({
      ...data.preferences,
      ...(command.target === "habits"
        ? { habitSort: sort }
        : { quitSort: sort }),
    });
    return validateTracker(data);
  }
  if (command.type === "reorder") {
    if (new Set(command.ids).size !== command.ids.length)
      throw new TrackerError("Duplicate items in reorder list.");
    if (command.target === "habits") {
      const byId = new Map(data.habits.map((h) => [h.id, h]));
      const ordered = command.ids.map((id) => {
        const item = byId.get(id);
        if (!item) throw new TrackerError("That habit no longer exists.");
        byId.delete(id);
        return item;
      });
      data.habits = [...ordered, ...byId.values()];
      data.preferences = preferencesSchema.parse({
        ...data.preferences,
        habitSort: { by: "custom", order: "asc" },
      });
    } else {
      const quits = data.quits ?? [];
      const byId = new Map(quits.map((q) => [q.id, q]));
      const ordered = command.ids.map((id) => {
        const item = byId.get(id);
        if (!item) throw new TrackerError("That quit no longer exists.");
        byId.delete(id);
        return item;
      });
      data.quits = [...ordered, ...byId.values()];
      data.preferences = preferencesSchema.parse({
        ...data.preferences,
        quitSort: { by: "custom", order: "asc" },
      });
    }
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
    const inputGoal = effectiveTrackingType(input);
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
          ...(input.reminderTime && inputGoal !== "checklist"
            ? { reminderTime: input.reminderTime }
            : {}),
          ...(input.items
            ? { items: input.items.map((item) => ({ ...item })) }
            : {}),
          ...(input.timer ? { timer: { ...input.timer } } : {}),
          ...(input.interval
            ? {
                interval: {
                  ...input.interval,
                  daysOfWeek: [...input.interval.daysOfWeek],
                },
              }
            : {}),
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
    const next: Omit<HabitSettings, "id" | "from" | "until"> = {
      active: baseline.active,
      trackingType: baseline.trackingType,
      target: baseline.target,
      unit: baseline.unit,
      ...(baseline.reminderTime ? { reminderTime: baseline.reminderTime } : {}),
      ...(baseline.items
        ? { items: baseline.items.map((item) => ({ ...item })) }
        : {}),
      ...(baseline.timer ? { timer: { ...baseline.timer } } : {}),
      ...(baseline.interval
        ? {
            interval: {
              ...baseline.interval,
              daysOfWeek: [...baseline.interval.daysOfWeek],
            },
          }
        : {}),
    };
    if (command.type === "edit") {
      const input = habitInputSchema.parse(command.input);
      const inputGoal = effectiveTrackingType(input);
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
          current.unit !== input.unit ||
          (current.reminderTime ?? undefined) !==
            (input.reminderTime ?? undefined) ||
          !checklistItemsEqual(current.items, input.items) ||
          !timerConfigEqual(current.timer, input.timer) ||
          !intervalConfigEqual(current.interval, input.interval))
      ) {
        const nextActive: Omit<HabitSettings, "id" | "from" | "until"> = {
          active: true,
          trackingType: input.trackingType,
          target: input.target,
          unit: input.unit,
          ...(input.reminderTime && inputGoal !== "checklist"
            ? { reminderTime: input.reminderTime }
            : {}),
          ...(input.items
            ? { items: input.items.map((item) => ({ ...item })) }
            : {}),
          ...(input.timer ? { timer: { ...input.timer } } : {}),
          ...(input.interval
            ? {
                interval: {
                  ...input.interval,
                  daysOfWeek: [...input.interval.daysOfWeek],
                },
              }
            : {}),
        };
        restartToday(habit, data, today, nextActive, context);
        if (!baseline.active)
          schedule(
            habit,
            data,
            tomorrow,
            { ...nextActive, active: false },
            context.id,
          );
        return validateTracker(data);
      }
      next.trackingType = input.trackingType;
      next.target = input.target;
      next.unit = input.unit;
      if (input.reminderTime && inputGoal !== "checklist")
        next.reminderTime = input.reminderTime;
      else delete next.reminderTime;
      if (input.items) next.items = input.items.map((item) => ({ ...item }));
      else delete next.items;
      if (input.timer) next.timer = { ...input.timer };
      else delete next.timer;
      if (input.interval)
        next.interval = {
          ...input.interval,
          daysOfWeek: [...input.interval.daysOfWeek],
        };
      else delete next.interval;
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
          ...(baseline.reminderTime
            ? { reminderTime: baseline.reminderTime }
            : {}),
          ...(baseline.items
            ? { items: baseline.items.map((item) => ({ ...item })) }
            : {}),
          ...(baseline.timer ? { timer: { ...baseline.timer } } : {}),
          ...(baseline.interval
            ? {
                interval: {
                  ...baseline.interval,
                  daysOfWeek: [...baseline.interval.daysOfWeek],
                },
              }
            : {}),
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
  const goal = effectiveTrackingType(settings);
  const previous = data.progress.find(
    (item) => item.habitId === habit.id && item.date === command.date,
  );
  let count: number;
  let checkedItems: string[] | undefined;
  let itemsSnapshot: ChecklistItem[] | undefined;
  if (command.type === "delta") {
    if (goal !== "counter")
      throw new TrackerError("This habit does not use a counter.");
    count = Math.min(
      settings.target,
      Math.max(0, (previous?.count ?? 0) + command.delta),
    );
  } else if (command.type === "setSeconds") {
    if (goal !== "timer")
      throw new TrackerError("This habit does not use a timer.");
    if (!Number.isSafeInteger(command.seconds) || command.seconds < 0)
      throw new TrackerError("Enter a valid elapsed duration.");
    count = Math.min(settings.target, Math.max(0, command.seconds));
  } else if (command.type === "checkItem") {
    if (goal !== "checklist" || !settings.items)
      throw new TrackerError("This habit does not use a checklist.");
    if ((previous?.version ?? 0) !== command.expectedVersion)
      throw new TrackerError(
        "Another tab changed this habit. Check the latest value and try again.",
      );
    const validIds = new Set(settings.items.map((item) => item.id));
    if (!validIds.has(command.itemId))
      throw new TrackerError("This check-in is no longer available.");
    const nextSet = new Set(previous?.checkedItems ?? []);
    if (command.checked) nextSet.add(command.itemId);
    else nextSet.delete(command.itemId);
    checkedItems = settings.items
      .map((item) => item.id)
      .filter((itemId) => nextSet.has(itemId));
    itemsSnapshot = settings.items.map((item) => ({ ...item }));
    count = checkedItems.length;
  } else {
    if (goal !== "boolean")
      throw new TrackerError("This habit does not use a single checkbox.");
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
    ...(checkedItems ? { checkedItems } : {}),
    ...(itemsSnapshot ? { itemsSnapshot } : {}),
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

type QuitCommand = Extract<TrackerCommand, { type: `quit${string}` }>;
const isQuitCommand = (command: TrackerCommand): command is QuitCommand =>
  command.type.startsWith("quit");
function applyQuitCommand(
  source: NonNullable<TrackerData["quits"]>,
  command: QuitCommand,
  today: string,
  timeZone: string,
  context: Context,
  folders: readonly Folder[],
) {
  const quits = source;
  const order = command;
  const now = context.now.toISOString();
  const find = (quitId: string) => {
    const quit = quits.find((item) => item.id === quitId);
    if (!quit) throw new TrackerError("That quit no longer exists.");
    return quit;
  };
  const live = (quitId: string) => {
    const quit = find(quitId);
    if (isQuitDeleted(quit))
      throw new TrackerError("Restore this quit before changing it.");
    return quit;
  };
  switch (order.type) {
    case "quitAdd": {
      if (quits.length >= 200)
        throw new TrackerError("You can track up to 200 quits.");
      const input = quitInputSchema.parse(order.input);
      if (order.mode === "checkin" && order.startedAt)
        throw new TrackerError("Daily check-ins start today.");
      const at = order.startedAt ? new Date(order.startedAt) : context.now;
      if (
        !Number.isFinite(at.getTime()) ||
        at > context.now ||
        at.getTime() < context.now.getTime() - 100 * 365.25 * 86_400_000
      )
        throw new TrackerError("Choose a start time that isn't in the future.");
      quits.push({
        id: context.id(),
        name: input.name,
        ...(input.icon ? { icon: input.icon } : {}),
        ...(input.milestones?.length
          ? {
              milestones: [...new Set(input.milestones)].sort((a, b) => a - b),
            }
          : {}),
        mode: order.mode,
        createdAt: now,
        start: { at: at.toISOString(), date: localDateAt(at, timeZone) },
        resets: [],
        checkins: [],
        deleted: [],
      });
      return quits;
    }
    case "quitEdit": {
      const quit = live(order.quitId);
      const input = quitInputSchema.parse(order.input);
      quit.name = input.name;
      if (input.icon) quit.icon = input.icon;
      else delete quit.icon;
      if (input.milestones !== undefined) {
        if (input.milestones.length > 0) {
          quit.milestones = [...new Set(input.milestones)].sort(
            (a, b) => a - b,
          );
        } else {
          delete quit.milestones;
        }
      }
      return quits;
    }
    case "quitReset": {
      const quit = live(order.quitId);
      const instant = order.at === undefined ? context.now : new Date(order.at);
      if (!Number.isFinite(instant.getTime()))
        throw new TrackerError("Choose a valid relapse time.");
      const date = localDateAt(instant, timeZone);
      const error = relapseError(quit, instant, date, context.now);
      if (error) throw new TrackerError(error);
      quit.resets.push({ at: instant.toISOString(), date });
      return quits;
    }
    case "quitUndoReset": {
      const quit = live(order.quitId);
      const last = quit.resets.at(-1);
      if (!last || last.at !== order.at || last.date !== today)
        throw new TrackerError("Only today's latest slip can be undone.");
      quit.resets.pop();
      return quits;
    }
    case "quitDeleteReset": {
      const quit = live(order.quitId);
      const index = quit.resets.findIndex(
        (reset) => reset.at === order.at && reset.date === order.date,
      );
      if (index === -1)
        throw new TrackerError("That relapse entry no longer exists.");
      quit.resets.splice(index, 1);
      return quits;
    }
    case "quitCheckin": {
      const quit = live(order.quitId);
      if (quit.mode !== "checkin")
        throw new TrackerError("This quit counts up automatically.");
      const yesterday = shiftDate(today, -1);
      if (
        (order.date !== today && order.date !== yesterday) ||
        order.date < quit.start.date
      )
        throw new TrackerError("You can check in for today or yesterday.");
      const has = quit.checkins.includes(order.date);
      if (order.checked && !has) {
        if (quit.resets.some((reset) => reset.date === order.date))
          throw new TrackerError("A slip is logged for that day.");
        quit.checkins.push(order.date);
        quit.checkins.sort();
      }
      if (!order.checked && has)
        quit.checkins = quit.checkins.filter((day) => day !== order.date);
      return quits;
    }
    case "quitDelete": {
      const quit = live(order.quitId);
      const last = quit.deleted.at(-1);
      if (last && last.until === today) last.until = null;
      else quit.deleted.push({ from: today, until: null });
      return quits;
    }
    case "quitRestore": {
      const quit = find(order.quitId);
      const last = quit.deleted.at(-1);
      if (!last || last.until !== null)
        throw new TrackerError("This quit isn't deleted.");
      if (last.from === today) quit.deleted.pop();
      else last.until = today;
      return quits;
    }
    case "quitPurge": {
      const ids = new Set(order.quitIds);
      for (const quitId of ids)
        if (!isQuitDeleted(find(quitId)))
          throw new TrackerError(
            "Delete this quit first; only deleted quits can be removed forever.",
          );
      return quits.filter((quit) => !ids.has(quit.id));
    }
    case "quitHidden": {
      const quit = find(order.quitId);
      if (order.hidden) quit.hidden = true;
      else delete quit.hidden;
      return quits;
    }
    case "quitFolder": {
      const quit = find(order.quitId);
      if (order.folderId === null) {
        delete quit.folderId;
      } else {
        const exists = folders.some((f) => f.id === order.folderId);
        if (!exists) throw new TrackerError("That folder no longer exists.");
        quit.folderId = order.folderId;
      }
      return quits;
    }
  }
}
