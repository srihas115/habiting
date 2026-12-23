import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const mocks = vi.hoisted(() => ({
  identity: vi.fn(),
  read: vi.fn(),
  readIfChanged: vi.fn(),
  mutate: vi.fn(),
}));
vi.mock("../../../server/auth/identity", () => ({
  requestIdentity: mocks.identity,
  identityCacheKey: () => "a".repeat(64),
}));
vi.mock("../../../server/cloud/repository", () => ({
  cloudRepository: () => ({
    read: mocks.read,
    readIfChanged: mocks.readIfChanged,
    mutate: mocks.mutate,
  }),
}));
const { GET, POST } = await import("./route");
const origin = "http://127.0.0.1:3000";
function request(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`${origin}/api/tracker`, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}
const mutation = {
  type: "initialize",
  requestId: "ecb47d1c-81d4-4a12-828f-695a359ba90e",
  timeZone: "UTC",
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.identity.mockResolvedValue({
    issuer: "https://accounts.google.com",
    subject: "synthetic-A",
  });
  vi.stubEnv(
    "HABITING_DATABASE_URL",
    "postgresql://habiting_runtime:synthetic@127.0.0.1:1/postgres",
  );
  vi.stubEnv("NEXTAUTH_URL", origin);
  vi.stubEnv("NEXTAUTH_SECRET", "synthetic-session-test-secret-long-enough");
  vi.stubEnv(
    "GOOGLE_CLIENT_ID",
    "1234567890-syntheticclientid01.apps.googleusercontent.com",
  );
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "synthetic-client-secret");
});
afterEach(() => vi.unstubAllEnvs());
describe("cloud API authorization and validation", () => {
  it("requires authentication for every read and write and never caches private responses", async () => {
    mocks.identity.mockResolvedValue(null);
    for (const response of [
      await GET(new NextRequest(`${origin}/api/tracker`)),
      await POST(request(mutation)),
    ]) {
      expect(response.status).toBe(401);
      expect(response.headers.get("cache-control")).toContain("no-store");
    }
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
  it("rejects cross-origin writes, JSON owner injection and invalid command dates", async () => {
    expect(
      (await POST(request(mutation, { origin: "https://evil.example" })))
        .status,
    ).toBe(403);
    expect(
      (await POST(request(mutation, { "sec-fetch-site": "cross-site" })))
        .status,
    ).toBe(403);
    expect(
      (await POST(request({ ...mutation, ownerId: "synthetic-B" }))).status,
    ).toBe(400);
    expect(
      (
        await POST(
          request({
            type: "command",
            requestId: mutation.requestId,
            command: {
              type: "delta",
              expectedToday: "2026-12-22",
              date: "2026-99-99",
              habitId: mutation.requestId,
              delta: 1,
            },
          }),
        )
      ).status,
    ).toBe(400);
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
  it("passes only the server-verified identity and redacts internal failures", async () => {
    mocks.mutate.mockResolvedValue({ revision: 1 });
    expect((await POST(request(mutation))).status).toBe(200);
    expect(mocks.mutate).toHaveBeenCalledWith(
      { issuer: "https://accounts.google.com", subject: "synthetic-A" },
      mutation,
    );
    mocks.read.mockRejectedValue(
      new Error("synthetic private connection string"),
    );
    const response = await GET(new NextRequest(`${origin}/api/tracker`));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private connection");
  });
  it("keeps authenticated local tracking available without a database and never accepts cloud writes", async () => {
    vi.stubEnv("HABITING_DATABASE_URL", "");
    const response = await GET(new NextRequest(`${origin}/api/tracker`));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      mode: "local",
      localOwnerKey: "a".repeat(64),
      data: null,
    });
    expect(mocks.read).not.toHaveBeenCalled();
    expect((await POST(request(mutation))).status).toBe(503);
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
  it("bounds streamed input before parsing", async () => {
    expect((await POST(request({ padding: "x".repeat(2005000) }))).status).toBe(
      413,
    );
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
  it("serves revision-only live-sync polls for a valid known revision", async () => {
    const identity = {
      issuer: "https://accounts.google.com",
      subject: "synthetic-A",
    };
    mocks.readIfChanged.mockResolvedValue({
      accountId: "acct",
      revision: 7,
      data: null,
      unchanged: true,
      serverTime: "2026-12-22T00:00:00.000Z",
    });
    const response = await GET(
      new NextRequest(`${origin}/api/tracker?known=7`),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toMatchObject({
      unchanged: true,
      revision: 7,
      mode: "cloud",
    });
    expect(mocks.readIfChanged).toHaveBeenCalledWith(identity, 7);
    expect(mocks.read).not.toHaveBeenCalled();
    // Malformed or out-of-range values fall back to a full, still-authorized read.
    mocks.read.mockResolvedValue({
      accountId: "acct",
      revision: 7,
      data: null,
    });
    for (const known of ["-1", "01", "1.5", "abc", "2147483648", ""]) {
      await GET(new NextRequest(`${origin}/api/tracker?known=${known}`));
    }
    expect(mocks.readIfChanged).toHaveBeenCalledTimes(1);
    expect(mocks.read).toHaveBeenCalledTimes(6);
    // Polls still require a verified session.
    mocks.identity.mockResolvedValue(null);
    expect(
      (await GET(new NextRequest(`${origin}/api/tracker?known=7`))).status,
    ).toBe(401);
    expect(mocks.readIfChanged).toHaveBeenCalledTimes(1);
  });
  it("accepts the timezone command through the cloud contract", async () => {
    mocks.mutate.mockResolvedValue({ revision: 2 });
    const change = {
      type: "command",
      requestId: mutation.requestId,
      command: {
        type: "timezone",
        timeZone: "Asia/Tokyo",
        expectedToday: "2026-12-22",
      },
    };
    expect((await POST(request(change))).status).toBe(200);
    expect(mocks.mutate).toHaveBeenCalledWith(expect.anything(), change);
    for (const timeZone of ["Mars/Olympus", ""]) {
      expect(
        (
          await POST(
            request({ ...change, command: { ...change.command, timeZone } }),
          )
        ).status,
      ).toBe(400);
    }
    expect(mocks.mutate).toHaveBeenCalledTimes(1);
  });
});
