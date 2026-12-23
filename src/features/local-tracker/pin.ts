import { z } from "zod";

export const PIN_PATTERN = /^\d{4}$/;

export const pinHashSchema = z
  .string()
  .regex(/^[0-9a-f]{16}:[0-9a-f]{64}$/, "Invalid PIN hash.");

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return toHex(new Uint8Array(digest));
}

export async function createPinHash(pin: string): Promise<string> {
  if (!PIN_PATTERN.test(pin)) {
    throw new Error("PIN must be 4 digits.");
  }
  const saltBytes = new Uint8Array(8);
  crypto.getRandomValues(saltBytes);
  const salt = toHex(saltBytes);
  const hash = await sha256Hex(`${salt}:${pin}`);
  return `${salt}:${hash}`;
}

export async function verifyPinHash(
  pin: string,
  stored: string,
): Promise<boolean> {
  if (!PIN_PATTERN.test(pin) || !pinHashSchema.safeParse(stored).success) {
    return false;
  }
  const [salt, expected] = stored.split(":");
  const actual = await sha256Hex(`${salt}:${pin}`);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i += 1) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
