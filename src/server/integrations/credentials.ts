import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";

const envelopeSchema = z.object({
  version: z.literal(1),
  keyId: z.string(),
  iv: z.string(),
  tag: z.string(),
  ciphertext: z.string(),
});
/** Standard AES-256-GCM via Node's implementation. Master keys stay outside the database. */
export function createCredentialVault(
  keyring: Readonly<Record<string, string>>,
  activeKeyId: string,
) {
  function keyFor(id: string) {
    const encoded = keyring[id];
    if (!encoded || !/^[A-Za-z0-9+/]{43}=$/.test(encoded))
      throw new Error("Credential key unavailable");
    const key = Buffer.from(encoded, "base64");
    if (key.length !== 32) throw new Error("Credential key unavailable");
    return key;
  }
  keyFor(activeKeyId);
  function aad(userId: string, connectionId: string) {
    z.uuid().parse(userId);
    z.uuid().parse(connectionId);
    return Buffer.from(
      JSON.stringify(["habiting.integration.v1", userId, connectionId]),
    );
  }
  return {
    seal(value: string, userId: string, connectionId: string) {
      if (!value || Buffer.byteLength(value) > 16_384)
        throw new Error("Invalid credential");
      const iv = randomBytes(12),
        cipher = createCipheriv("aes-256-gcm", keyFor(activeKeyId), iv);
      cipher.setAAD(aad(userId, connectionId));
      const ciphertext = Buffer.concat([
        cipher.update(value, "utf8"),
        cipher.final(),
      ]);
      return {
        version: 1 as const,
        keyId: activeKeyId,
        iv: iv.toString("base64"),
        tag: cipher.getAuthTag().toString("base64"),
        ciphertext: ciphertext.toString("base64"),
      };
    },
    open(input: unknown, userId: string, connectionId: string) {
      try {
        const item = envelopeSchema.parse(input),
          iv = Buffer.from(item.iv, "base64"),
          tag = Buffer.from(item.tag, "base64");
        if (
          iv.length !== 12 ||
          tag.length !== 16 ||
          item.ciphertext.length > 24_000
        )
          throw new Error();
        const decipher = createDecipheriv(
          "aes-256-gcm",
          keyFor(item.keyId),
          iv,
        );
        decipher.setAAD(aad(userId, connectionId));
        decipher.setAuthTag(tag);
        return Buffer.concat([
          decipher.update(Buffer.from(item.ciphertext, "base64")),
          decipher.final(),
        ]).toString("utf8");
      } catch {
        throw new Error("Unable to open integration credential");
      }
    },
  };
}
