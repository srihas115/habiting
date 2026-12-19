import "server-only";
export type IntegrationErrorCode =
  | "reauthorize"
  | "rate-limited"
  | "unavailable"
  | "invalid-data"
  | "unsupported";
/** Only these safe codes cross into logs/UI; provider response bodies and credentials do not. */
export class IntegrationError extends Error {
  constructor(
    readonly code: IntegrationErrorCode,
    readonly retryAfterMs?: number,
  ) {
    super(`Integration ${code}`);
  }
}
