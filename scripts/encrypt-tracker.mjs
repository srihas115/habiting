// Offline maintenance only. Never import this entry point into the web app.
import { Client } from "pg";
import { seal, storageKey, unseal } from "../src/server/cloud/encryption.ts";
import { databaseTls } from "../src/server/cloud/tls.ts";

export async function migrate(client, key) {
  if (!key) throw new Error("Encryption key required");
  await client.query("BEGIN");
  try {
    await client.query("SET LOCAL lock_timeout = '5s'");
    // Fail instead of silently skipping accounts hidden by row security.
    await client.query("SET LOCAL row_security = off");
    await client.query(
      "LOCK TABLE habiting_sync.accounts IN ACCESS EXCLUSIVE MODE",
    );
    const { rows } = await client.query(
      "SELECT id FROM habiting_sync.accounts WHERE state IS NOT NULL",
    );
    let converted = 0;
    for (const { id } of rows) {
      const {
        rows: [row],
      } = await client.query(
        "SELECT state FROM habiting_sync.accounts WHERE id=$1",
        [id],
      );
      if (Object.hasOwn(row.state, "encrypted")) {
        unseal(row.state, id, key);
        continue;
      }
      const raw = JSON.stringify(row.state);
      const encrypted = seal(raw, id, key);
      if (unseal(JSON.parse(encrypted), id, key) !== raw)
        throw new Error("Verification failed");
      await client.query(
        "UPDATE habiting_sync.accounts SET state=$1::jsonb WHERE id=$2",
        [encrypted, id],
      );
      converted++;
    }
    await client.query(
      `ALTER TABLE habiting_sync.accounts DROP CONSTRAINT IF EXISTS tracker_ciphertext_only`,
    );
    await client.query(`ALTER TABLE habiting_sync.accounts ADD CONSTRAINT tracker_ciphertext_only CHECK (
      state IS NULL OR (
        state ?& ARRAY['encrypted','nonce','tag','ciphertext']
        AND (state->>'encrypted') IS NOT DISTINCT FROM 'aes-256-gcm-v1'
        AND state - ARRAY['encrypted','nonce','tag','ciphertext'] = '{}'::jsonb
      ))`);
    await client.query("COMMIT");
    return converted;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  const key = storageKey(process.env);
  const connectionString = process.env.HABITING_MIGRATION_URL;
  if (!key || !connectionString || process.argv[2] !== "--apply")
    throw new Error("Missing migration configuration");
  const url = new URL(connectionString);
  if (url.search || !["postgres:", "postgresql:"].includes(url.protocol))
    throw new Error("Use a PostgreSQL URL without query parameters");
  const client = new Client({
    connectionString,
    ssl: databaseTls(url.hostname),
  });
  try {
    await client.connect();
    console.log("Converted accounts:", await migrate(client, key));
  } finally {
    await client.end();
  }
}

if (import.meta.main) {
  main().catch(() => {
    console.error(
      "Encryption migration failed. Verify configuration, database access and backup before retrying.",
    );
    process.exitCode = 1;
  });
}
