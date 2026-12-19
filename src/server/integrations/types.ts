import "server-only";
import type { ActivitySnapshot } from "../../integrations/model";
import type { ProviderId } from "../../integrations/catalog";
import type { IntegrationErrorCode } from "./errors";
export type SyncRequest = {
  connectionId: string;
  localDate: string;
  timeZone: string;
};
export interface ProviderAdapter {
  readonly id: ProviderId;
  readonly metrics: readonly string[];
  fetchDay(
    request: SyncRequest,
    accessToken: string,
    observedAt: Date,
  ): Promise<ActivitySnapshot[]>;
}
export type Connection = {
  id: string;
  userId: string;
  provider: ProviderId;
  status: "connected" | "reauthorize" | "disconnected";
  generation: number;
  timeZone: string;
  lastSuccessfulSyncAt: string | null;
};
/** Implement with a database transaction and caller-verified ownership before activating routes. */
export interface SyncRepository {
  getOwnedConnection(
    userId: string,
    connectionId: string,
  ): Promise<Connection | null>;
  claim(connection: Connection, request: SyncRequest): Promise<string | null>;
  // Must decrypt only after owner/generation validation; never return credentials to the UI.
  readAccessToken(connection: Connection): Promise<string>;
  // Recheck ownership, generation, connected status and lease atomically; stale workers must not resurrect revoked data.
  commit(
    connection: Connection,
    lease: string,
    snapshots: ActivitySnapshot[],
    succeededAt: string,
  ): Promise<boolean>;
  fail(
    connection: Connection,
    lease: string,
    error: IntegrationErrorCode,
  ): Promise<void>;
}
