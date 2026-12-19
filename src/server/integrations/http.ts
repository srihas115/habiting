import "server-only";
import { IntegrationError } from "./errors";

export type Transport = (url: string, init: RequestInit) => Promise<Response>;
export async function fetchWakaTimeSummary(
  url: URL,
  token: string,
  transport: Transport = fetch,
): Promise<unknown> {
  // Do not turn the provider transport into a generic authenticated proxy/SSRF endpoint.
  if (
    url.origin !== "https://api.wakatime.com" ||
    url.pathname !== "/api/v1/users/current/summaries" ||
    url.username ||
    url.password
  )
    throw new IntegrationError("unsupported");
  if (!token || /[\r\n]/.test(token)) throw new IntegrationError("reauthorize");
  let response: Response;
  try {
    response = await transport(url.toString(), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new IntegrationError("unavailable");
  }
  if (response.status === 401) throw new IntegrationError("reauthorize");
  if (response.status === 429) {
    const raw = response.headers.get("retry-after"),
      seconds = raw === null ? NaN : Number(raw);
    const delay = Number.isFinite(seconds)
      ? Math.max(0, seconds * 1000)
      : raw
        ? Math.max(0, Date.parse(raw) - Date.now())
        : 60_000;
    throw new IntegrationError(
      "rate-limited",
      Number.isFinite(delay) ? delay : 60_000,
    );
  }
  if (response.status === 403) throw new IntegrationError("reauthorize");
  if (response.status >= 500 || response.status === 202)
    throw new IntegrationError("unavailable");
  if (response.status !== 200) throw new IntegrationError("invalid-data");
  try {
    return await response.json();
  } catch {
    throw new IntegrationError("invalid-data");
  }
}

/** Return a queue delay, not an in-request sleep. Rate limits always override the jittered delay. */
export function retryDelay(
  error: IntegrationError,
  attempt: number,
  random = Math.random,
) {
  if (!["rate-limited", "unavailable"].includes(error.code) || attempt >= 5)
    return null;
  if (!Number.isInteger(attempt) || attempt < 0)
    throw new RangeError("Invalid attempt");
  const jitter = Math.min(1, Math.max(0, random()));
  return Math.max(
    error.retryAfterMs ?? 0,
    Math.min(900_000, 30_000 * 2 ** attempt) * (0.5 + 0.5 * jitter),
  );
}
