import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { seal, storageKey, unseal } from "./encryption";

describe("tracker encryption", () => {
  it("rejects incomplete and invalid configuration", () => {
    const key = randomBytes(32);
    const env = {
      ...process.env,
      HABITING_DATA_ENCRYPTION: "v1",
      HABITING_DATA_KEY: key.toString("base64"),
    };
    expect(storageKey(env)).toEqual(key);
    expect(() =>
      storageKey({ ...env, HABITING_DATA_KEY: undefined }),
    ).toThrow();
    expect(() =>
      storageKey({ ...env, HABITING_DATA_ENCRYPTION: undefined }),
    ).toThrow();
    expect(() => storageKey({ ...env, HABITING_DATA_KEY: "short" })).toThrow();
  });
  it("authenticates the owner, ciphertext, tag and format", () => {
    const key = randomBytes(32);
    const record = JSON.parse(seal("🔒 private data", "a", key));
    expect(unseal(record, "a", key)).toBe("🔒 private data");
    expect(() => unseal(record, "b", key)).toThrow();
    for (const field of ["nonce", "tag", "ciphertext"]) {
      const bytes = Buffer.from(record[field], "base64");
      bytes[0] ^= 1;
      expect(() =>
        unseal({ ...record, [field]: bytes.toString("base64") }, "a", key),
      ).toThrow();
    }
    expect(() =>
      unseal({ ...record, encrypted: "unknown" }, "a", key),
    ).toThrow();
  });
});
