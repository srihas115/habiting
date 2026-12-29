import "server-only";
import { seal, unseal, storageKey } from "./encryption";
import { createHash, randomUUID } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { readDatabaseConfiguration } from "../../config/database";
import {
  applyCommand,
  purgeExpired,
  emptyTracker,
  parseBackup,
  serializeTracker,
  TrackerError,
  type TrackerData,
} from "../../features/local-tracker/model";
import {
  CloudError,
  type CloudDocument,
  type CloudMutation,
} from "../../features/cloud-tracker/contracts";
import type { CloudIdentity } from "../auth/identity";
import { databaseTls } from "./tls";

type Account = { id: string; state: TrackerData | null; revision: number };
let pool: Pool | undefined;
export function cloudRepository() {
  const config = readDatabaseConfiguration(process.env);
  if (!config)
    throw new CloudError(
      503,
      "Cloud storage is being connected. Your browser history has not been changed.",
    );
  if (!pool) {
    pool = new Pool({
      ...config,
      ssl: databaseTls(new URL(config.connectionString).hostname),
      max: 2,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      allowExitOnIdle: true,
    });
    // Never log connection errors (they can contain hosts, SQL or account data).
    pool.on("error", ignorePoolError);
  }
  return new CloudRepository(pool, storageKey(process.env));
}
function ignorePoolError() {
  /* A failed idle client is evicted by pg. */
}
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}
export function mutationFingerprint(value: CloudMutation) {
  return createHash("sha256").update(canonical(value)).digest("hex");
}
/** Transactions run as a non-owner, non-BYPASSRLS login, never postgres/service_role. */
export class CloudRepository {
  constructor(
    private pool: Pool,
    private readonly key: Buffer | null,
  ) {}
  private async transaction<T>(
    identity: CloudIdentity,
    operation: (client: PoolClient) => Promise<T>,
  ) {
    if (
      identity.issuer !== "https://accounts.google.com" ||
      !identity.subject ||
      identity.subject.length > 2048
    )
      throw new CloudError(401, "Sign in with Google to open your habits.");
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL statement_timeout = '8s'");
      await client.query("SET LOCAL lock_timeout = '5s'");
      const role = await client.query<{ safe: boolean }>(
        "SELECT current_user = 'habiting_runtime' AND NOT rolsuper AND NOT rolbypassrls AS safe FROM pg_catalog.pg_roles WHERE rolname = current_user",
      );
      if (role.rows[0]?.safe !== true)
        throw new CloudError(
          503,
          "Cloud storage requires its restricted application login.",
        );
      await client.query(
        "SELECT set_config('habiting.issuer', $1, true), set_config('habiting.subject', $2, true)",
        [identity.issuer, identity.subject],
      );
      const result = await operation(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
  private async account(client: PoolClient, identity: CloudIdentity) {
    await client.query(
      "INSERT INTO habiting_sync.accounts (issuer, subject) VALUES ($1, $2) ON CONFLICT (issuer, subject) DO NOTHING",
      [identity.issuer, identity.subject],
    );
    const result = await client.query<
      Omit<Account, "state"> & { state: Record<string, unknown> | null }
    >(
      `SELECT id, state, revision FROM habiting_sync.accounts WHERE issuer = $1 AND subject = $2 FOR UPDATE`,
      [identity.issuer, identity.subject],
    );
    if (!result.rows[0])
      throw new CloudError(403, "Your habits could not be opened.");
    const row = result.rows[0];
    if (row.state === null) return { ...row, state: null };
    const encrypted = Object.hasOwn(row.state, "encrypted");
    if (encrypted && !this.key)
      throw new CloudError(503, "Tracker encryption is unavailable.");
    const state = parseBackup(
      encrypted && this.key
        ? unseal(row.state, row.id, this.key)
        : JSON.stringify(row.state),
    );
    const clean = purgeExpired(state, new Date());
    if (clean !== state) return this.save(client, row.id, clean);
    // The FOR UPDATE lock protects conversion without changing logical revisions.
    if (!encrypted && this.key) {
      await client.query(
        "UPDATE habiting_sync.accounts SET state = $1::jsonb WHERE id = $2",
        [seal(serializeTracker(state), row.id, this.key), row.id],
      );
    }
    return { ...row, state };
  }
  private async save(client: PoolClient, id: string, data: TrackerData) {
    const raw = serializeTracker(data);
    const updated = await client.query<Pick<Account, "id" | "revision">>(
      "UPDATE habiting_sync.accounts SET state = $1::jsonb, revision = revision + 1, updated_at = now() WHERE id = $2 RETURNING id, revision",
      [this.key ? seal(raw, id, this.key) : raw, id],
    );
    return { ...updated.rows[0], state: data };
  }
  private document(row: Account): CloudDocument {
    return {
      accountId: row.id,
      revision: row.revision,
      data: row.state,
      serverTime: new Date().toISOString(),
    };
  }
  read(identity: CloudIdentity) {
    return this.transaction(identity, async (client) =>
      this.document(await this.account(client, identity)),
    );
  }
  mutate(identity: CloudIdentity, mutation: CloudMutation) {
    return this.transaction(identity, async (client) => {
      // A single owner-row lock serializes all commands, including first-device setup.
      const row = await this.account(client, identity);
      const fingerprint = mutationFingerprint(mutation);
      const receipt = await client.query<{ fingerprint: string }>(
        "SELECT fingerprint FROM habiting_sync.receipts WHERE account_id = $1 AND request_id = $2",
        [row.id, mutation.requestId],
      );
      if (receipt.rows[0]) {
        if (receipt.rows[0].fingerprint !== fingerprint)
          throw new CloudError(
            409,
            "That request was already used for a different change.",
          );
        return this.document(row);
      }
      let state: TrackerData;
      if (mutation.type === "initialize") {
        if (row.state !== null)
          throw new CloudError(
            409,
            "Your account already has habits. Refresh to open them.",
          );
        state = emptyTracker(mutation.timeZone, new Date());
      } else if (mutation.type === "import") {
        if (row.revision !== mutation.expectedRevision)
          throw new CloudError(
            409,
            "Another device changed your habits. Refresh and review the backup again.",
          );
        state = parseBackup(serializeTracker(mutation.data));
      } else {
        if (row.state === null)
          throw new CloudError(409, "Choose your timezone before tracking.");
        try {
          state = applyCommand(
            parseBackup(JSON.stringify(row.state)),
            mutation.command,
            { now: new Date(), id: randomUUID },
          );
        } catch (error) {
          if (error instanceof TrackerError)
            throw new CloudError(409, error.message);
          throw error;
        }
      }
      const updated = await this.save(
        client,
        row.id,
        purgeExpired(state, new Date()),
      );
      await client.query(
        "INSERT INTO habiting_sync.receipts (account_id, request_id, fingerprint) VALUES ($1, $2, $3)",
        [row.id, mutation.requestId, fingerprint],
      );
      return this.document(updated);
    });
  }
}
