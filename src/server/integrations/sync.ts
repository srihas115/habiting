import "server-only";
import { z } from "zod";
import { localDate, snapshotSchema, timeZone } from "../../integrations/model";
import { localDateAt } from "../../domain/dates";
import { IntegrationError } from "./errors";
import type { ProviderAdapter, SyncRepository } from "./types";
const requestSchema = z.object({ connectionId: z.uuid(), localDate, timeZone });

/** Called only with a server-verified application user ID; no public route is enabled yet. */
export async function synchronizeDay(
  userId: string,
  input: unknown,
  repository: SyncRepository,
  adapters: readonly ProviderAdapter[],
  now = new Date(),
) {
  z.uuid().parse(userId);
  const request = requestSchema.parse(input);
  const connection = await repository.getOwnedConnection(
    userId,
    request.connectionId,
  );
  if (
    !connection ||
    connection.userId !== userId ||
    connection.status !== "connected"
  )
    throw new IntegrationError("unsupported");
  if (
    connection.timeZone !== request.timeZone ||
    request.localDate > localDateAt(now, request.timeZone)
  )
    throw new IntegrationError("invalid-data");
  const adapter = adapters.find((item) => item.id === connection.provider);
  if (!adapter) throw new IntegrationError("unsupported");
  const lease = await repository.claim(connection, request);
  if (!lease) return { state: "busy" as const };
  try {
    const token = await repository.readAccessToken(connection);
    const snapshots = z
      .array(snapshotSchema)
      .min(1)
      .parse(await adapter.fetchDay(request, token, now));
    for (const item of snapshots) {
      if (
        item.connectionId !== connection.id ||
        item.provider !== connection.provider ||
        item.localDate !== request.localDate ||
        item.timeZone !== request.timeZone ||
        !adapter.metrics.includes(item.metric)
      )
        throw new IntegrationError("invalid-data");
    }
    const saved = await repository.commit(
      connection,
      lease,
      snapshots,
      now.toISOString(),
    );
    return { state: saved ? ("synced" as const) : ("stale" as const) };
  } catch (cause) {
    const error =
      cause instanceof IntegrationError
        ? cause
        : new IntegrationError("invalid-data");
    await repository.fail(connection, lease, error.code);
    throw error;
  }
}
