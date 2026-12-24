import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  GOOGLE_ISSUER,
  signMobileToken,
} from "../../../../server/auth/mobile-token";

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  mutate: vi.fn(),
}));

vi.mock("../../../../server/cloud/repository", () => ({
  cloudRepository: () => ({ read: mocks.read, mutate: mocks.mutate }),
}));

const { GET, POST } = await import("./route");

const origin = "http://127.0.0.1:3000";
const secret = "synthetic-mobile-tracker-secret-long-enough-0000";
const mutation = {
  type: "initialize",
  requestId: "ecb47d1c-81d4-4a12-828f-695a359ba90e",
  timeZone: "UTC",
};

function bearerHeader(sub = "synthetic-mobile-A") {
  const token = signMobileToken(
    { iss: GOOGLE_ISSUER, sub, email: "synthetic@example.test" },
    { secret },
  );
  return `Bearer ${token}`;
}

function postRequest(
  body: unknown,
  headers: Record<string, string> = { authorization: bearerHeader() },
) {
  return new NextRequest(`${origin}/api/mobile/tracker`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv(
    "HABITING_DATABASE_URL",
    "postgresql://habiting_runtime:synthetic@127.0.0.1:1/postgres",
  );
  vi.stubEnv("NEXTAUTH_URL", origin);
  vi.stubEnv("NEXTAUTH_SECRET", secret);
  vi.stubEnv(
    "GOOGLE_CLIENT_ID",
    "1234567890-syntheticclientid01.apps.googleusercontent.com",
  );
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "synthetic-client-secret");
});

afterEach(() => vi.unstubAllEnvs());

describe("mobile tracker API authorization and contracts", () => {
  it("requires a valid bearer token for GET and POST and never caches responses", async () => {
    const expired = signMobileToken(
      { iss: GOOGLE_ISSUER, sub: "synthetic-mobile-A" },
      { secret, now: Date.now() - 120_000, ttlSeconds: 60 },
    );

    for (const auth of ["", "Bearer invalid.token", `Bearer ${expired}`]) {
      const headers = auth ? { authorization: auth } : undefined;
      for (const response of [
        await GET(new NextRequest(`${origin}/api/mobile/tracker`, { headers })),
        await POST(postRequest(mutation, headers ?? {})),
      ]) {
        expect(response.status).toBe(401);
        expect(response.headers.get("cache-control")).toContain("no-store");
      }
    }
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("reads cloud tracker using verified bearer identity", async () => {
    mocks.read.mockResolvedValue({
      accountId: "acc-1",
      revision: 3,
      data: null,
      serverTime: "2026-12-23T00:00:00.000Z",
    });

    const response = await GET(
      new NextRequest(`${origin}/api/mobile/tracker`, {
        headers: { authorization: bearerHeader("google|mobile-42") },
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.read).toHaveBeenCalledWith({
      issuer: GOOGLE_ISSUER,
      subject: "google|mobile-42",
    });
    expect(await response.json()).toMatchObject({
      mode: "cloud",
      accountId: "acc-1",
      revision: 3,
      data: null,
    });
  });

  it("returns 503 on POST when database is not configured", async () => {
    vi.stubEnv("HABITING_DATABASE_URL", "");
    const response = await POST(postRequest(mutation));
    expect(response.status).toBe(503);
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("validates content-type, payload size, and cloud mutation schema", async () => {
    expect(
      (
        await POST(
          new NextRequest(`${origin}/api/mobile/tracker`, {
            method: "POST",
            headers: {
              authorization: bearerHeader(),
              "content-type": "text/plain",
            },
            body: JSON.stringify(mutation),
          }),
        )
      ).status,
    ).toBe(415);

    expect(
      (await POST(postRequest({ ...mutation, ownerId: "other" }))).status,
    ).toBe(400);

    expect(
      (await POST(postRequest({ padding: "x".repeat(2005000) }))).status,
    ).toBe(413);

    mocks.mutate.mockResolvedValue({ revision: 1 });
    const ok = await POST(postRequest(mutation));
    expect(ok.status).toBe(200);
    expect(mocks.mutate).toHaveBeenCalledWith(
      { issuer: GOOGLE_ISSUER, subject: "synthetic-mobile-A" },
      mutation,
    );
  });
});
