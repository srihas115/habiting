import { migrate } from "../../../scripts/encrypt-tracker.mjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { CloudRepository } from "./repository";
import { localDateAt } from "../../domain/dates";
const socket = process.env.HABITING_TEST_DATABASE_SOCKET;
if (!socket || !/\/habiting-db-[A-Za-z0-9]+$/.test(socket))
  throw new Error(
    "Run only through npm run test:db using its disposable Unix socket.",
  );
const options = { host: socket, port: 55439, database: "postgres", max: 4 };
const admin = new Pool({ ...options, user: "postgres" });
const runtime = new Pool({ ...options, user: "habiting_runtime" });
const key = randomBytes(32);
const repository = new CloudRepository(runtime, key);
const identity = () => ({
  issuer: "https://accounts.google.com",
  subject: `synthetic|${randomUUID()}`,
});
const today = () => localDateAt(new Date(), "UTC");
async function tracker() {
  const owner = identity();
  await repository.mutate(owner, {
    type: "initialize",
    requestId: randomUUID(),
    timeZone: "UTC",
  });
  const doc = await repository.mutate(owner, {
    type: "command",
    requestId: randomUUID(),
    command: {
      type: "add",
      expectedToday: today(),
      input: {
        name: "Synthetic reading",
        trackingType: "counter",
        target: 10,
        unit: "pages",
      },
    },
  });
  return { owner, doc, habitId: doc.data!.habits[0].id };
}
beforeAll(async () => {
  await admin.query("ALTER ROLE habiting_runtime LOGIN");
});
afterAll(async () => {
  await runtime.end();
  await admin.end();
});
describe("real PostgreSQL cloud tracker", () => {
  it("encrypts new and legacy documents without changing the client revision", async () => {
    const { owner, doc } = await tracker();
    const stored = async () =>
      (
        await admin.query(
          "SELECT state FROM habiting_sync.accounts WHERE id=$1",
          [doc.accountId],
        )
      ).rows[0].state;
    const first = await stored();
    expect(first.encrypted).toBe("aes-256-gcm-v1");
    expect(JSON.stringify(first)).not.toContain("Synthetic reading");
    await expect(
      new CloudRepository(runtime, null).read(owner),
    ).rejects.toThrow();
    await expect(
      new CloudRepository(runtime, randomBytes(32)).read(owner),
    ).rejects.toThrow();
    expect(await stored()).toEqual(first);
    await admin.query(
      "UPDATE habiting_sync.accounts SET state=$1::jsonb WHERE id=$2",
      [JSON.stringify(doc.data), doc.accountId],
    );
    expect(await repository.read(owner)).toMatchObject({
      data: doc.data,
      revision: doc.revision,
    });
    const migrated = await stored();
    expect(migrated.encrypted).toBe(first.encrypted);
    expect(migrated.nonce).not.toBe(first.nonce);
    expect((await repository.read(owner)).data).toEqual(doc.data);
  });
  it("persists expiration once across concurrent reads", async () => {
    const { owner, doc } = await tracker();
    const settings = doc.data!.habits[0].settings[0];
    settings.active = false;
    settings.from = "2020-01-01";
    await admin.query(
      "UPDATE habiting_sync.accounts SET state=$1::jsonb WHERE id=$2",
      [JSON.stringify(doc.data), doc.accountId],
    );
    const results = await Promise.all([
      repository.read(owner),
      repository.read(owner),
    ]);
    for (const result of results) {
      expect(result.data?.habits).toEqual([]);
      expect(result.revision).toBe(doc.revision + 1);
    }
  });
  it("keeps Google subjects separate even when email would be the same", async () => {
    const a = await tracker();
    const b = identity();
    const other = await repository.read(b);
    expect(other.data).toBeNull();
    expect(other.accountId).not.toBe(a.doc.accountId);
    expect((await repository.read(a.owner)).data?.habits[0].name).toBe(
      "Synthetic reading",
    );
  });
  it("serializes concurrent increments and deduplicates retries across connections", async () => {
    const { owner, habitId } = await tracker();
    const command = {
      type: "delta" as const,
      habitId,
      date: today(),
      delta: 1 as const,
      expectedToday: today(),
    };
    const first = {
      type: "command" as const,
      requestId: randomUUID(),
      command,
    };
    await Promise.all([
      repository.mutate(owner, first),
      repository.mutate(owner, first),
      repository.mutate(owner, { ...first, requestId: randomUUID() }),
    ]);
    const doc = await repository.read(owner);
    expect(doc.data!.progress[0].count).toBe(2);
    expect(doc.revision).toBe(4);
    await expect(
      repository.mutate(owner, {
        ...first,
        command: { ...command, delta: -1 },
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
  it("rejects stale checkbox writes and stale backup replacement without losing progress", async () => {
    const owner = identity();
    const initial = await repository.mutate(owner, {
      type: "initialize",
      requestId: randomUUID(),
      timeZone: "UTC",
    });
    const doc = await repository.mutate(owner, {
      type: "command",
      requestId: randomUUID(),
      command: {
        type: "add",
        expectedToday: today(),
        input: {
          name: "Synthetic checkbox",
          trackingType: "boolean",
          target: 1,
          unit: "",
        },
      },
    });
    const command = {
      type: "check" as const,
      habitId: doc.data!.habits[0].id,
      date: today(),
      checked: true,
      expectedVersion: 0,
      expectedToday: today(),
    };
    await repository.mutate(owner, {
      type: "command",
      requestId: randomUUID(),
      command,
    });
    await expect(
      repository.mutate(owner, {
        type: "command",
        requestId: randomUUID(),
        command: { ...command, checked: false },
      }),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      repository.mutate(owner, {
        type: "import",
        requestId: randomUUID(),
        data: initial.data!,
        expectedRevision: initial.revision,
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await repository.read(owner)).data!.progress[0].count).toBe(1);
  });
  it("does not overwrite a first device's state during concurrent setup", async () => {
    const owner = identity();
    const results = await Promise.allSettled([
      repository.mutate(owner, {
        type: "initialize",
        requestId: randomUUID(),
        timeZone: "UTC",
      }),
      repository.mutate(owner, {
        type: "initialize",
        requestId: randomUUID(),
        timeZone: "America/Chicago",
      }),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await repository.read(owner)).revision).toBe(1);
  });
  it("enforces ownership in SQL and clears identity when a pooled transaction ends", async () => {
    const a = await tracker();
    const b = await tracker();
    const client = await runtime.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "SELECT set_config('habiting.issuer', $1, true), set_config('habiting.subject', $2, true)",
        [a.owner.issuer, a.owner.subject],
      );
      expect(
        (
          await client.query(
            "SELECT id FROM habiting_sync.accounts WHERE id=$1",
            [b.doc.accountId],
          )
        ).rows,
      ).toEqual([]);
      expect(
        (
          await client.query(
            "UPDATE habiting_sync.accounts SET revision=99 WHERE id=$1 RETURNING id",
            [b.doc.accountId],
          )
        ).rows,
      ).toEqual([]);
      await client.query("COMMIT");
      expect(
        (await client.query("SELECT id FROM habiting_sync.accounts")).rows,
      ).toEqual([]);
    } finally {
      client.release();
    }
  });
  it("forces RLS and rejects cross-owner receipts, identity edits and client access", async () => {
    const a = await tracker();
    const b = await tracker();
    const policies = await admin.query(
      "SELECT count(*)::integer AS total FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='habiting_sync' AND c.relrowsecurity AND c.relforcerowsecurity",
    );
    expect(policies.rows[0].total).toBe(2);
    for (const role of ["anon", "authenticated", "service_role"]) {
      const rights = await admin.query(
        "SELECT has_schema_privilege($1, 'habiting_sync', 'USAGE') AS access",
        [role],
      );
      expect(rights.rows[0].access).toBe(false);
    }
    const client = await runtime.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "SELECT set_config('habiting.issuer', $1, true), set_config('habiting.subject', $2, true)",
        [a.owner.issuer, a.owner.subject],
      );
      expect(
        (
          await client.query(
            "SELECT request_id FROM habiting_sync.receipts WHERE account_id=$1",
            [b.doc.accountId],
          )
        ).rows,
      ).toEqual([]);
      await client.query("SAVEPOINT denied");
      await expect(
        client.query(
          "INSERT INTO habiting_sync.receipts(account_id, request_id, fingerprint) VALUES($1,$2,$3)",
          [b.doc.accountId, randomUUID(), "a".repeat(64)],
        ),
      ).rejects.toMatchObject({ code: "42501" });
      await client.query("ROLLBACK TO SAVEPOINT denied");
      await expect(
        client.query(
          "UPDATE habiting_sync.accounts SET subject=$1 WHERE id=$2",
          ["synthetic-forged", a.doc.accountId],
        ),
      ).rejects.toMatchObject({ code: "42501" });
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });
  it("refuses privileged runtime connections and incomplete identities", async () => {
    await expect(
      new CloudRepository(admin, null).read(identity()),
    ).rejects.toMatchObject({ status: 503 });
    await expect(
      repository.read({ issuer: "https://evil.example", subject: "synthetic" }),
    ).rejects.toMatchObject({ status: 401 });
    await expect(
      repository.read({ issuer: "https://accounts.google.com", subject: "" }),
    ).rejects.toMatchObject({ status: 401 });
  });
  it("persists a timezone change without moving recorded days", async () => {
    const a = await tracker();
    await repository.mutate(a.owner, {
      type: "command",
      requestId: randomUUID(),
      command: {
        type: "delta",
        expectedToday: today(),
        habitId: a.habitId,
        date: today(),
        delta: 1,
      },
    });
    const moved = await repository.mutate(a.owner, {
      type: "command",
      requestId: randomUUID(),
      command: {
        type: "timezone",
        expectedToday: today(),
        timeZone: "Asia/Tokyo",
      },
    });
    expect(moved.data?.timeZone).toBe("Asia/Tokyo");
    expect(moved.data?.progress[0]).toMatchObject({
      date: today(),
      count: 1,
      recordedTimeZone: "UTC",
    });
    expect((await repository.read(a.owner)).data?.timeZone).toBe("Asia/Tokyo");
  });
  it("bulk converts inactive rows, preserves revisions and blocks plaintext writes", async () => {
    const owner = identity();
    const doc = await new CloudRepository(runtime, null).mutate(owner, {
      type: "initialize",
      requestId: randomUUID(),
      timeZone: "UTC",
    });
    const client = await admin.connect();
    try {
      await expect(migrate(client, key)).resolves.toBeGreaterThan(0);
      await expect(migrate(client, key)).resolves.toBe(0);
      await expect(migrate(client, randomBytes(32))).rejects.toThrow();
      await expect(
        client.query("UPDATE habiting_sync.accounts SET state=$1 WHERE id=$2", [
          JSON.stringify(doc.data),
          doc.accountId,
        ]),
      ).rejects.toMatchObject({ code: "23514" });
      expect(await repository.read(owner)).toMatchObject({
        data: doc.data,
        revision: doc.revision,
      });
    } finally {
      await client.query(
        "ALTER TABLE habiting_sync.accounts DROP CONSTRAINT IF EXISTS tracker_ciphertext_only",
      );
      client.release();
    }
  });
});
