import "server-only";
import { z } from "zod";
import { localDateAt, nextLocalDate } from "../../domain/dates";
import {
  CloudError,
  mutationSchema,
} from "../../features/cloud-tracker/contracts";
import {
  dayView,
  habitInputSchema,
  shiftDate,
} from "../../features/local-tracker/model";
import {
  bestDays,
  currentDays,
  earnedMilestones,
  isQuitDeleted,
  quitDayState,
  quitInputSchema,
} from "../../features/quit/model";
import type { CloudIdentity } from "../auth/identity";
import { cloudRepository } from "../cloud/repository";

const date = z.string().refine((value) => {
  try {
    nextLocalDate(value);
    return true;
  } catch {
    return false;
  }
}, "Use a real calendar date in YYYY-MM-DD format.");
const requestId = z
  .uuid()
  .describe(
    "A new UUID for this action. Reuse it and all arguments unchanged when retrying the same action.",
  );
const schemas = {
  get_today_summary: z.strictObject({ date: date.optional() }),
  get_progress_overview: z.strictObject({
    days: z.number().int().min(1).max(60).default(14),
  }),
  log_habit: z.strictObject({
    requestId,
    habit: z.string().trim().min(1).max(120),
    delta: z.union([z.literal(1), z.literal(-1)]),
    expectedVersion: z
      .number()
      .int()
      .nonnegative()
      .optional()
      .describe(
        "For a checkbox, send progressVersion from the read result. Reuse unchanged on retry.",
      ),
    date,
    expectedToday: date,
  }),
  create_habit: z.strictObject({
    requestId,
    ...habitInputSchema.shape,
    trackingType: habitInputSchema.shape.trackingType.default("boolean"),
    target: habitInputSchema.shape.target.default(1),
    unit: habitInputSchema.shape.unit.default(""),
    expectedToday: date,
  }),
  create_quit: z.strictObject({
    requestId,
    ...quitInputSchema.shape,
    mode: z.enum(["automatic", "checkin"]).default("automatic"),
    expectedToday: date,
  }),
  check_in_quit: z.strictObject({
    requestId,
    quitId: z.uuid(),
    date,
    checked: z.boolean(),
    expectedToday: date,
  }),
};
const descriptions: Record<keyof typeof schemas, string> = {
  get_today_summary:
    "Read habits, IDs, dated targets, counts and proportional score for today or a given local date. Use before logging to get IDs and today's date. No eligible habits means a null score.",
  get_progress_overview:
    "Review the last 1–60 local calendar days and quit streaks. Includes per-habit counts, dated targets and quit states. Presumed automatic days are not confirmed; missed check-ins are not slips.",
  log_habit:
    "Increment or decrement a counter by one, or check/uncheck a checkbox (delta 1/-1). Use an ID from a read tool; a unique name is also accepted. Checkboxes require expectedVersion from progressVersion. Ask before writes. Supply date, expectedToday and a stable requestId; reuse unchanged on retry.",
  create_habit:
    "Create a checkbox or counter habit starting today at zero. Ask the user first. Checkbox target must be 1. Supply expectedToday from a read tool and a new requestId; reuse unchanged on retry.",
  create_quit:
    "Create a quit tracker starting today. Ask the user for its name and mode; never infer sensitive behaviors. Automatic means presumed success; checkin requires daily confirmation. Supply expectedToday and a stable requestId.",
  check_in_quit:
    "Confirm or undo a daily quit check-in for today or yesterday. Use quitId from get_progress_overview. Ask the user before recording. This never records a slip or resets a streak. Supply expectedToday and a stable requestId.",
};
export const mcpTools = Object.entries(schemas).map(([name, schema]) => ({
  name,
  description: descriptions[name as keyof typeof schemas],
  inputSchema: z.toJSONSchema(schema, { io: "input" }),
  annotations: {
    readOnlyHint: name.startsWith("get_"),
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
}));

function summary(data: Parameters<typeof dayView>[0], date: string) {
  const view = dayView(data, date);
  return {
    date,
    scorePercent: view.score,
    completed: view.completed,
    total: view.total,
    habits: view.rows.map(({ habit, settings, entry, count, fraction }) => ({
      id: habit.id,
      name: habit.name,
      trackingType: settings.trackingType,
      count,
      target: settings.target,
      unit: settings.unit,
      done: fraction >= 1,
      progressVersion: entry?.version ?? 0,
    })),
  };
}

export function toolContent(payload: Record<string, unknown>, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(payload) }],
    ...(isError ? { isError: true } : { structuredContent: payload }),
  };
}

/** Reuses the app's commands, transaction receipts and RLS; never accepts an owner ID. */
export async function callTool(
  identity: CloudIdentity,
  name: string,
  args: unknown,
) {
  if (!Object.hasOwn(schemas, name))
    return toolContent({ error: "Unknown tool." }, true);
  const parsed = schemas[name as keyof typeof schemas].safeParse(args);
  if (!parsed.success)
    return toolContent(
      { error: "Invalid tool arguments. Follow the input schema." },
      true,
    );
  const repo = cloudRepository();
  const doc = await repo.read(identity);
  const data = doc.data;
  if (!data)
    return toolContent(
      {
        error:
          "Open habiting and choose your timezone before connecting your tracker.",
      },
      true,
    );
  const today = localDateAt(new Date(), data.timeZone);
  if (name === "get_today_summary") {
    const input = schemas.get_today_summary.parse(args);
    const day = input.date ?? today;
    if (day > today)
      return toolContent({ error: "Future progress is not available." }, true);
    return toolContent({
      today,
      timeZone: data.timeZone,
      ...summary(data, day),
    });
  }
  if (name === "get_progress_overview") {
    const { days } = schemas.get_progress_overview.parse(args);
    return toolContent({
      today,
      timeZone: data.timeZone,
      dailyHistory: Array.from({ length: days }, (_, i) =>
        summary(data, shiftDate(today, -i)),
      ),
      quits: (data.quits ?? [])
        .filter((q) => !isQuitDeleted(q))
        .map((q) => ({
          id: q.id,
          name: q.name,
          mode: q.mode,
          todayState: quitDayState(q, today, today),
          currentDays: currentDays(q, today),
          bestDays: bestDays(q, today),
          milestones: earnedMilestones(bestDays(q, today)),
          recentDays: Array.from({ length: days }, (_, i) => {
            const date = shiftDate(today, -i);
            return { date, state: quitDayState(q, date, today) };
          }),
        })),
    });
  }
  let mutation;
  if (name === "log_habit") {
    const input = schemas.log_habit.parse(args);
    const rows = dayView(data, input.date).rows;
    const exact = rows.find((r) => r.habit.id === input.habit);
    const matches = exact
      ? [exact]
      : rows.filter(
          (r) => r.habit.name.toLowerCase() === input.habit.toLowerCase(),
        );
    if (matches.length !== 1)
      return toolContent(
        {
          error:
            "Habit not found or name is ambiguous. Read the date and use its habit ID.",
        },
        true,
      );
    const row = matches[0];
    if (
      row.settings.trackingType === "boolean" &&
      input.expectedVersion === undefined
    )
      return toolContent(
        {
          error:
            "Read this checkbox first and supply its progressVersion as expectedVersion.",
        },
        true,
      );
    mutation = {
      requestId: input.requestId,
      type: "command",
      command:
        row.settings.trackingType === "boolean"
          ? {
              type: "check",
              habitId: row.habit.id,
              date: input.date,
              checked: input.delta === 1,
              expectedVersion: input.expectedVersion,
              expectedToday: input.expectedToday,
            }
          : {
              type: "delta",
              habitId: row.habit.id,
              date: input.date,
              delta: input.delta,
              expectedToday: input.expectedToday,
            },
    };
  } else if (name === "create_habit") {
    const { requestId, expectedToday, ...input } =
      schemas.create_habit.parse(args);
    mutation = {
      requestId,
      type: "command",
      command: { type: "add", input, expectedToday },
    };
  } else if (name === "create_quit") {
    const { requestId, expectedToday, mode, ...input } =
      schemas.create_quit.parse(args);
    mutation = {
      requestId,
      type: "command",
      command: { type: "quitAdd", input, mode, expectedToday },
    };
  } else {
    const { requestId, ...input } = schemas.check_in_quit.parse(args);
    mutation = {
      requestId,
      type: "command",
      command: { type: "quitCheckin", ...input },
    };
  }
  const validated = mutationSchema.safeParse(mutation);
  if (!validated.success)
    return toolContent(
      { error: "Invalid tracker change. Check targets and tool arguments." },
      true,
    );
  try {
    const updated = await repo.mutate(identity, validated.data);
    const command =
      validated.data.type === "command" ? validated.data.command : null;
    const date = command && "date" in command ? command.date : today;
    return toolContent({
      requestId: validated.data.requestId,
      revision: updated.revision,
      today,
      timeZone: data.timeZone,
      ...(updated.data ? summary(updated.data, date) : {}),
    });
  } catch (error) {
    if (error instanceof CloudError && error.status < 500)
      return toolContent({ error: error.message }, true);
    throw error;
  }
}
