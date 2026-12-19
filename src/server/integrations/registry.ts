import "server-only";
import { z } from "zod";
import { createWakaTimeAdapter } from "./providers/wakatime";
import type { ProviderAdapter } from "./types";
/** A feature flag is necessary, not sufficient: only authenticated composition code may supply adapters to a worker. */
export function integrationAdapters(
  flags: unknown = {},
): readonly ProviderAdapter[] {
  const parsed = z
    .object({ wakatime: z.boolean().default(false) })
    .strict()
    .parse(flags);
  return parsed.wakatime ? [createWakaTimeAdapter()] : [];
}
