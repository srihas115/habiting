import { z } from "zod";

export const PIN_PATTERN = /^\d{4}$/;
export const HIDDEN_PASSWORD_MIN_LENGTH = 4;
export const HIDDEN_PASSWORD_MAX_LENGTH = 128;

const saltedHashSchema = z
  .string()
  .regex(/^[0-9a-f]{16}:[0-9a-f]{64}$/, "Invalid PIN hash.");

export const pinHashSchema = saltedHashSchema;
export const hiddenPasswordHashSchema = z
  .string()
  .regex(/^[0-9a-f]{16}:[0-9a-f]{64}$/, "Invalid password hash.");

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return toHex(new Uint8Array(digest));
}

async function createSaltedHash(secret: string): Promise<string> {
  const saltBytes = new Uint8Array(8);
  crypto.getRandomValues(saltBytes);
  const salt = toHex(saltBytes);
  const hash = await sha256Hex(`${salt}:${secret}`);
  return `${salt}:${hash}`;
}

async function verifySaltedHash(
  secret: string,
  stored: string,
): Promise<boolean> {
  if (!saltedHashSchema.safeParse(stored).success) {
    return false;
  }
  const [salt, expected] = stored.split(":");
  const actual = await sha256Hex(`${salt}:${secret}`);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i += 1) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export async function createPinHash(pin: string): Promise<string> {
  if (!PIN_PATTERN.test(pin)) {
    throw new Error("PIN must be 4 digits.");
  }
  return createSaltedHash(pin);
}

export async function verifyPinHash(
  pin: string,
  stored: string,
): Promise<boolean> {
  if (!PIN_PATTERN.test(pin)) {
    return false;
  }
  return verifySaltedHash(pin, stored);
}

export function isValidHiddenPassword(password: string): boolean {
  return (
    password.length >= HIDDEN_PASSWORD_MIN_LENGTH &&
    password.length <= HIDDEN_PASSWORD_MAX_LENGTH
  );
}

export async function createHiddenPasswordHash(
  password: string,
): Promise<string> {
  if (!isValidHiddenPassword(password)) {
    throw new Error(
      `Password must be ${HIDDEN_PASSWORD_MIN_LENGTH} to ${HIDDEN_PASSWORD_MAX_LENGTH} characters.`,
    );
  }
  return createSaltedHash(password);
}

export async function verifyHiddenPasswordHash(
  password: string,
  stored: string,
): Promise<boolean> {
  if (!isValidHiddenPassword(password)) {
    return false;
  }
  return verifySaltedHash(password, stored);
}
