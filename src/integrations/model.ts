import { z } from "zod";
import { nextLocalDate } from "../domain/dates";

export const providerId = z.enum([
  "github",
  "wakatime",
  "strava",
  "fitbit",
  "anki",
  "duolingo",
  "leetcode",
]);
export const localDate = z.string().refine((value) => {
  try {
    nextLocalDate(value);
    return true;
  } catch {
    return false;
  }
}, "Invalid local date");
export const timeZone = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, "Invalid IANA timezone");
export const snapshotSchema = z.object({
  connectionId: z.uuid(),
  provider: providerId,
  metric: z.string().min(1).max(80),
  localDate,
  timeZone,
  value: z.number().finite().nonnegative(),
  observedAt: z.iso.datetime(),
  source: z.literal("daily-total"),
});
export type ActivitySnapshot = z.infer<typeof snapshotSchema>;
export const criterionSchema = z.object({
  metric: z.string().min(1).max(80),
  threshold: z.number().finite().positive(),
});
export type Criterion = z.infer<typeof criterionSchema>;

/** Daily totals replace their previous version; they are never added as new events. */
export function snapshotKey(input: ActivitySnapshot) {
  const item = snapshotSchema.parse(input);
  return JSON.stringify([
    item.connectionId,
    item.provider,
    item.metric,
    item.localDate,
    item.timeZone,
  ]);
}
export function reconcileSnapshots(
  previous: readonly ActivitySnapshot[],
  incoming: readonly ActivitySnapshot[],
) {
  const result = new Map<string, ActivitySnapshot>();
  for (const input of [...previous, ...incoming]) {
    const item = snapshotSchema.parse(input),
      key = snapshotKey(item),
      current = result.get(key);
    if (
      !current ||
      Date.parse(item.observedAt) > Date.parse(current.observedAt)
    )
      result.set(key, item);
    else if (
      Date.parse(item.observedAt) === Date.parse(current.observedAt) &&
      item.value !== current.value
    )
      throw new Error("Conflicting snapshot version");
  }
  return [...result.values()];
}

/** Import failure is represented by no new snapshot, never a synthetic zero. */
export function evaluateCriterion(
  snapshot: ActivitySnapshot | null,
  criterion: Criterion,
) {
  const rule = criterionSchema.parse(criterion);
  if (!snapshot) return { state: "unknown" as const, fraction: null };
  const activity = snapshotSchema.parse(snapshot);
  if (activity.metric !== rule.metric)
    throw new Error("Metric does not match habit criterion");
  const fraction = Math.min(1, activity.value / rule.threshold);
  return {
    state: fraction === 1 ? ("complete" as const) : ("partial" as const),
    fraction,
  };
}

/** Conservative overlap policy: manual and imported evidence do not double count the same work. */
export function effectiveHabitCount(
  manualCount: number,
  externalFraction: number | null,
  target: number,
) {
  if (
    !Number.isSafeInteger(target) ||
    target <= 0 ||
    !Number.isSafeInteger(manualCount) ||
    manualCount < 0
  )
    throw new RangeError("Invalid habit progress");
  if (
    externalFraction !== null &&
    (!Number.isFinite(externalFraction) ||
      externalFraction < 0 ||
      externalFraction > 1)
  )
    throw new RangeError("Invalid external progress");
  const projected = (externalFraction ?? 0) * target;
  const nearest = Math.round(projected);
  // Correct only machine-precision error at an integer boundary, not actual partial units.
  const imported =
    Math.abs(projected - nearest) <= Number.EPSILON * Math.max(1, projected) * 2
      ? nearest
      : Math.floor(projected);
  return Math.min(target, Math.max(manualCount, imported));
}
