import { z } from "zod";
import { nextLocalDate } from "../../domain/dates";
import { quitInputSchema, quitModes } from "../quit/model";
import { yearlyGoalInputSchema } from "../yearly/model";
import { hiddenPasswordHashSchema, pinHashSchema } from "../local-tracker/pin";
import {
  deleteTimings,
  habitInputSchema,
  habitRingColorModes,
  habitViews,
  hiddenDecoyContents,
  hiddenDecoyModes,
  quitIndicators,
  quitViews,
  sortPreferenceSchema,
  timeZoneSchema,
  validateTracker,
  type TrackerData,
} from "../local-tracker/model";

const day = z.string().refine((value) => {
  try {
    nextLocalDate(value);
    return true;
  } catch {
    return false;
  }
});
const dated = { expectedToday: day };
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...dated, type: z.literal("add"), input: habitInputSchema }),
  z.strictObject({ ...dated, type: z.literal("clearAll") }),
  z.strictObject({
    ...dated,
    type: z.literal("purge"),
    habitIds: z.array(z.uuid()).min(1).max(1000),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("preferences"),
    deleteTiming: z.enum(deleteTimings).optional(),
    habitView: z.enum(habitViews).optional(),
    quitView: z.enum(quitViews).optional(),
    quitIndicator: z.enum(quitIndicators).optional(),
    habitRingColors: z.enum(habitRingColorModes).optional(),
    moveCompletedToBottom: z.boolean().optional(),
    confirmQuitReset: z.boolean().optional(),
    notificationsEnabled: z.boolean().optional(),
    showWhatsNew: z.boolean().optional(),
    showYearlyTab: z.boolean().optional(),
    blurOnTabOut: z.boolean().optional(),
    pinHash: pinHashSchema.nullable().optional(),
    hiddenPasswordHash: hiddenPasswordHashSchema.nullable().optional(),
    hiddenDecoyMode: z.enum(hiddenDecoyModes).optional(),
    hiddenDecoyPinHash: pinHashSchema.nullable().optional(),
    hiddenDecoyContent: z.enum(hiddenDecoyContents).optional(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("yearlyAdd"),
    input: yearlyGoalInputSchema,
  }),
  z.strictObject({
    ...dated,
    type: z.literal("yearlyEdit"),
    goalId: z.uuid(),
    input: yearlyGoalInputSchema,
  }),
  z.strictObject({
    ...dated,
    type: z.literal("yearlyDelta"),
    goalId: z.uuid(),
    delta: z.union([z.literal(1), z.literal(-1)]),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("yearlySetCount"),
    goalId: z.uuid(),
    count: z.number().int().nonnegative().max(1_000_000),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("yearlyDelete"),
    goalId: z.uuid(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("habitHidden"),
    habitId: z.uuid(),
    hidden: z.boolean(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitHidden"),
    quitId: z.uuid(),
    hidden: z.boolean(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("folderAdd"),
    name: z.string().trim().min(1).max(60),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("folderRename"),
    folderId: z.uuid(),
    name: z.string().trim().min(1).max(60),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("folderDelete"),
    folderId: z.uuid(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("habitFolder"),
    habitId: z.uuid(),
    folderId: z.uuid().nullable(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitFolder"),
    quitId: z.uuid(),
    folderId: z.uuid().nullable(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("sort"),
    target: z.enum(["habits", "quits"]),
    sort: sortPreferenceSchema,
  }),
  z.strictObject({
    ...dated,
    type: z.literal("reorder"),
    target: z.enum(["habits", "quits"]),
    ids: z.array(z.uuid()).max(200),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("timezone"),
    timeZone: timeZoneSchema,
  }),
  z.strictObject({
    ...dated,
    type: z.literal("edit"),
    habitId: z.uuid(),
    input: habitInputSchema,
    startsToday: z.boolean().optional(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("active"),
    habitId: z.uuid(),
    active: z.boolean(),
    startsToday: z.boolean().optional(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitAdd"),
    input: quitInputSchema,
    mode: z.enum(quitModes),
    startedAt: z.iso.datetime().optional(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitEdit"),
    quitId: z.uuid(),
    input: quitInputSchema,
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitReset"),
    quitId: z.uuid(),
    at: z.iso.datetime().optional(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitUndoReset"),
    quitId: z.uuid(),
    at: z.iso.datetime(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitDeleteReset"),
    quitId: z.uuid(),
    at: z.iso.datetime(),
    date: day,
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitCheckin"),
    quitId: z.uuid(),
    date: day,
    checked: z.boolean(),
  }),
  z.strictObject({ ...dated, type: z.literal("quitDelete"), quitId: z.uuid() }),
  z.strictObject({
    ...dated,
    type: z.literal("quitRestore"),
    quitId: z.uuid(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("quitPurge"),
    quitIds: z.array(z.uuid()).min(1).max(1000),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("delta"),
    habitId: z.uuid(),
    date: day,
    delta: z.union([z.literal(1), z.literal(-1)]),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("check"),
    habitId: z.uuid(),
    date: day,
    checked: z.boolean(),
    expectedVersion: z.number().int().nonnegative(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("checkItem"),
    habitId: z.uuid(),
    date: day,
    itemId: z.uuid(),
    checked: z.boolean(),
    expectedVersion: z.number().int().nonnegative(),
  }),
  z.strictObject({
    ...dated,
    type: z.literal("setSeconds"),
    habitId: z.uuid(),
    date: day,
    seconds: z.number().int().nonnegative().max(86_400),
  }),
]);
const tracker = z.unknown().transform((value, ctx): TrackerData => {
  try {
    return validateTracker(value);
  } catch {
    ctx.addIssue({ code: "custom", message: "Invalid tracker backup" });
    return z.NEVER;
  }
});
export const mutationSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("initialize"),
    requestId: z.uuid(),
    timeZone: timeZoneSchema,
  }),
  z.strictObject({
    type: z.literal("import"),
    requestId: z.uuid(),
    data: tracker,
    expectedRevision: z.number().int().nonnegative().max(2147483646),
  }),
  z.strictObject({
    type: z.literal("command"),
    requestId: z.uuid(),
    command: commandSchema,
  }),
]);
export type CloudMutation = z.infer<typeof mutationSchema>;
export type CloudDocument = {
  mode?: "cloud" | "local";
  localOwnerKey?: string;
  accountId: string;
  revision: number;
  data: TrackerData | null;
  serverTime: string;
};
export class CloudError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
