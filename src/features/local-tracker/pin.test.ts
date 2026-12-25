import { describe, expect, it } from "vitest";
import {
  createHiddenPasswordHash,
  createPinHash,
  hiddenPasswordHashSchema,
  pinHashSchema,
  verifyHiddenPasswordHash,
  verifyPinHash,
} from "./pin";

describe("PIN hashing", () => {
  it("creates a salted SHA-256 hash and verifies matching 4-digit PINs", async () => {
    const hash = await createPinHash("1234");
    expect(pinHashSchema.safeParse(hash).success).toBe(true);
    expect(await verifyPinHash("1234", hash)).toBe(true);
    expect(await verifyPinHash("0000", hash)).toBe(false);
    expect(await verifyPinHash("123", hash)).toBe(false);
    expect(await verifyPinHash("abcd", hash)).toBe(false);
  });

  it("uses unique salts for identical PINs", async () => {
    const a = await createPinHash("4242");
    const b = await createPinHash("4242");
    expect(a).not.toBe(b);
    expect(await verifyPinHash("4242", a)).toBe(true);
    expect(await verifyPinHash("4242", b)).toBe(true);
  });

  it("rejects non-4-digit PINs when creating", async () => {
    await expect(createPinHash("123")).rejects.toThrow("PIN must be 4 digits.");
    await expect(createPinHash("12345")).rejects.toThrow(
      "PIN must be 4 digits.",
    );
    await expect(createPinHash("12a4")).rejects.toThrow(
      "PIN must be 4 digits.",
    );
  });
});

describe("Hidden Habits password hashing", () => {
  it("creates a salted SHA-256 hash and verifies matching passwords", async () => {
    const hash = await createHiddenPasswordHash("my-secret-pass");
    expect(hiddenPasswordHashSchema.safeParse(hash).success).toBe(true);
    expect(await verifyHiddenPasswordHash("my-secret-pass", hash)).toBe(true);
    expect(await verifyHiddenPasswordHash("wrong-pass", hash)).toBe(false);
    expect(await verifyHiddenPasswordHash("abc", hash)).toBe(false);
  });

  it("rejects too-short passwords when creating", async () => {
    await expect(createHiddenPasswordHash("abc")).rejects.toThrow(
      "Password must be 4 to 128 characters.",
    );
  });
});
