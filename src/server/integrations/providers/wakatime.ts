import "server-only";
import { z } from "zod";
import { localDate, timeZone } from "../../../integrations/model";
import { IntegrationError } from "../errors";
import { fetchWakaTimeSummary, type Transport } from "../http";
import type { ProviderAdapter } from "../types";

const summarySchema = z.object({
  data: z.array(
    z.object({
      grand_total: z.object({
        total_seconds: z.number().finite().nonnegative(),
      }),
      range: z.object({ date: localDate, timezone: timeZone }),
    }),
  ),
});
/** Minimal payload extraction: never retain project names, files, languages or machine names. */
export function createWakaTimeAdapter(transport?: Transport): ProviderAdapter {
  return {
    id: "wakatime",
    metrics: ["coding.seconds"],
    async fetchDay(request, token, observedAt) {
      const date = localDate.parse(request.localDate),
        zone = timeZone.parse(request.timeZone);
      if (!Number.isFinite(observedAt.getTime()))
        throw new IntegrationError("invalid-data");
      const url = new URL(
        "https://api.wakatime.com/api/v1/users/current/summaries",
      );
      url.search = new URLSearchParams({
        start: date,
        end: date,
        timezone: zone,
      }).toString();
      const parsed = summarySchema.safeParse(
        await fetchWakaTimeSummary(url, token, transport),
      );
      if (!parsed.success || parsed.data.data.length !== 1)
        throw new IntegrationError("invalid-data");
      const day = parsed.data.data[0];
      if (day.range.date !== date || day.range.timezone !== zone)
        throw new IntegrationError("invalid-data");
      return [
        {
          connectionId: request.connectionId,
          provider: "wakatime",
          metric: "coding.seconds",
          localDate: date,
          timeZone: zone,
          value: day.grand_total.total_seconds,
          observedAt: observedAt.toISOString(),
          source: "daily-total",
        },
      ];
    },
  };
}
