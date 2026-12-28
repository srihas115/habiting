import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";

const envelope = z.strictObject({
  encrypted: z.literal("aes-256-gcm-v1"),
  nonce: z.base64().length(16),
  tag: z.base64().length(24),
  ciphertext: z.base64().min(4),
});

export function storageKey(env: NodeJS.ProcessEnv) {
  const raw = env.HABITING_DATA_KEY;
  if (raw === undefined && env.HABITING_DATA_ENCRYPTION === undefined)
    return null; // Explicit rollout: existing deployments stay compatible.
  if (!raw || env.HABITING_DATA_ENCRYPTION !== "v1")
    throw new Error("Incomplete tracker encryption configuration.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32 || key.toString("base64") !== raw)
    throw new Error("Invalid tracker encryption key.");
  return key;
}

export function seal(raw: string, id: string, key: Buffer) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from("habiting:accounts:v1:" + id));
  const bytes = Buffer.concat([cipher.update(raw, "utf8"), cipher.final()]);
  return JSON.stringify({
    encrypted: "aes-256-gcm-v1",
    nonce: nonce.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    ciphertext: bytes.toString("base64"),
  });
}

export function unseal(value: unknown, id: string, key: Buffer) {
  const record = envelope.parse(value);
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(record.nonce, "base64"),
    { authTagLength: 16 },
  );
  decipher.setAAD(Buffer.from("habiting:accounts:v1:" + id));
  decipher.setAuthTag(Buffer.from(record.tag, "base64"));
  return Buffer.concat([
    decipher.update(record.ciphertext, "base64"),
    decipher.final(),
  ]).toString("utf8");
}
