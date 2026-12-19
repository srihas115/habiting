import { describe, expect, it, vi } from "vitest";
import { createWakaTimeAdapter } from "./providers/wakatime";
import { IntegrationError } from "./errors";
import { fetchWakaTimeSummary, retryDelay } from "./http";
import { synchronizeDay } from "./sync";
import { createCredentialVault } from "./credentials";
import { integrationAdapters } from "./registry";
import type { Connection, SyncRepository } from "./types";
const userId = "22222222-2222-4222-8222-222222222222";
const connection: Connection = {
  id: "11111111-1111-4111-8111-111111111111",
  userId,
  provider: "wakatime",
  status: "connected",
  generation: 1,
  timeZone: "America/Chicago",
  lastSuccessfulSyncAt: "2026-12-18T22:00:00Z",
};
const input = {
  connectionId: connection.id,
  localDate: "2026-12-19",
  timeZone: connection.timeZone,
};
const now = new Date("2026-12-19T22:00:00Z");
const payload = (seconds = 1800) => ({
  data: [
    {
      grand_total: { total_seconds: seconds },
      range: { date: input.localDate, timezone: input.timeZone },
      projects: [{ name: "never-retained" }],
    },
  ],
});
function repository(): SyncRepository {
  return {
    getOwnedConnection: vi.fn(async () => connection),
    claim: vi.fn(async () => "lease"),
    readAccessToken: vi.fn(async () => "test-oauth-access-token"),
    commit: vi.fn(async () => true),
    fail: vi.fn(async () => {}),
  };
}
describe("WakaTime adapter", () => {
  it("accepts an explicit successful zero without inventing missing-day data", async () => {
    const rows = await createWakaTimeAdapter(async () =>
      Response.json(payload(0)),
    ).fetchDay(input, "test", now);
    expect(rows).toHaveLength(1);
    expect(rows[0].value).toBe(0);
  });
  it("honors the provider's Retry-After interval", async () => {
    const adapter = createWakaTimeAdapter(
      async () =>
        new Response(null, { status: 429, headers: { "Retry-After": "600" } }),
    );
    await expect(adapter.fetchDay(input, "test", now)).rejects.toMatchObject({
      code: "rate-limited",
      retryAfterMs: 600000,
    });
  });

  it("requests a time-zoned summary with a server bearer token and stores only the minimum", async () => {
    const transport = vi.fn(async () => Response.json(payload()));
    const rows = await createWakaTimeAdapter(transport).fetchDay(
      input,
      "test-token",
      now,
    );
    const [url, init] = transport.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(new URL(url).searchParams.get("timezone")).toBe("America/Chicago");
    expect(init).toMatchObject({
      headers: { Authorization: "Bearer test-token" },
      cache: "no-store",
      redirect: "error",
    });
    expect(rows[0]).toMatchObject({
      value: 1800,
      metric: "coding.seconds",
      localDate: input.localDate,
    });
    expect(JSON.stringify(rows)).not.toContain("never-retained");
  });
  it.each([
    { data: [] },
    { data: [payload().data[0], payload().data[0]] },
    payload(-1),
    {
      data: [
        {
          ...payload().data[0],
          range: { date: input.localDate, timezone: "UTC" },
        },
      ],
    },
    {
      data: [
        {
          ...payload().data[0],
          range: { date: "2026-12-18", timezone: input.timeZone },
        },
      ],
    },
  ])("rejects incomplete or misaligned daily data", async (body) => {
    await expect(
      createWakaTimeAdapter(async () => Response.json(body)).fetchDay(
        input,
        "test",
        now,
      ),
    ).rejects.toMatchObject({ code: "invalid-data" });
  });
  it.each([
    [401, "reauthorize"],
    [403, "reauthorize"],
    [429, "rate-limited"],
    [500, "unavailable"],
    [202, "unavailable"],
  ])("classifies HTTP %s without exposing its body", async (status, code) => {
    const adapter = createWakaTimeAdapter(
      async () =>
        new Response("private provider response", { status: Number(status) }),
    );
    await expect(adapter.fetchDay(input, "test", now)).rejects.toMatchObject({
      code,
      message: `Integration ${code}`,
    });
  });
  it("never follows credential-bearing redirects or requests arbitrary URLs", async () => {
    const transport = vi.fn(async () => Response.json(payload()));
    await expect(
      fetchWakaTimeSummary(new URL("https://example.com/"), "test", transport),
    ).rejects.toMatchObject({ code: "unsupported" });
    expect(transport).not.toHaveBeenCalled();
  });
  it("maps network errors without leaking request credentials", async () => {
    await expect(
      createWakaTimeAdapter(async () => {
        throw new Error("test-token");
      }).fetchDay(input, "test-token", now),
    ).rejects.toThrow("Integration unavailable");
  });
});
describe("sync orchestration contract", () => {
  it("validates ownership before decrypting credentials or calling providers", async () => {
    const repo = repository();
    repo.getOwnedConnection = vi.fn(async () => null);
    await expect(synchronizeDay(userId, input, repo, [])).rejects.toMatchObject(
      { code: "unsupported" },
    );
    expect(repo.readAccessToken).not.toHaveBeenCalled();
    expect(repo.claim).not.toHaveBeenCalled();
  });
  it("commits only successful validated imports", async () => {
    const repo = repository();
    const adapter = createWakaTimeAdapter(async () => Response.json(payload()));
    await expect(
      synchronizeDay(userId, input, repo, [adapter], now),
    ).resolves.toEqual({ state: "synced" });
    expect(repo.commit).toHaveBeenCalledOnce();
    expect(repo.fail).not.toHaveBeenCalled();
  });
  it("preserves progress and last success when the provider fails", async () => {
    const repo = repository();
    await expect(
      synchronizeDay(
        userId,
        input,
        repo,
        [
          createWakaTimeAdapter(
            async () => new Response(null, { status: 500 }),
          ),
        ],
        now,
      ),
    ).rejects.toMatchObject({ code: "unavailable" });
    expect(repo.commit).not.toHaveBeenCalled();
    expect(connection.lastSuccessfulSyncAt).toBe("2026-12-18T22:00:00Z");
    expect(repo.fail).toHaveBeenCalledWith(connection, "lease", "unavailable");
  });
  it("does not fetch during another active lease", async () => {
    const repo = repository();
    repo.claim = vi.fn(async () => null);
    await expect(
      synchronizeDay(userId, input, repo, [createWakaTimeAdapter()], now),
    ).resolves.toEqual({ state: "busy" });
    expect(repo.readAccessToken).not.toHaveBeenCalled();
  });
  it("recognizes disconnect/generation changes at commit time", async () => {
    const repo = repository();
    repo.commit = vi.fn(async () => false);
    await expect(
      synchronizeDay(
        userId,
        input,
        repo,
        [createWakaTimeAdapter(async () => Response.json(payload()))],
        now,
      ),
    ).resolves.toEqual({ state: "stale" });
  });
  it("rejects future dates and current-zone mismatches before fetching", async () => {
    for (const request of [
      { ...input, localDate: "2026-12-20" },
      { ...input, timeZone: "UTC" },
    ]) {
      const repo = repository();
      await expect(
        synchronizeDay(userId, request, repo, [], now),
      ).rejects.toMatchObject({ code: "invalid-data" });
      expect(repo.claim).not.toHaveBeenCalled();
    }
  });
});
describe("retries and rollout gates", () => {
  it("bounds backoff, honors Retry-After and stops on auth errors", () => {
    expect(retryDelay(new IntegrationError("unavailable"), 0, () => 0)).toBe(
      15000,
    );
    expect(retryDelay(new IntegrationError("unavailable"), 4, () => 1)).toBe(
      480000,
    );
    expect(retryDelay(new IntegrationError("rate-limited", 3600000), 0)).toBe(
      3600000,
    );
    expect(retryDelay(new IntegrationError("unavailable"), 5)).toBeNull();
    expect(retryDelay(new IntegrationError("reauthorize"), 0)).toBeNull();
    expect(retryDelay(new IntegrationError("invalid-data"), 0)).toBeNull();
  });
  it("defaults every adapter off and cannot enable unauthorized providers", () => {
    expect(integrationAdapters()).toEqual([]);
    expect(
      integrationAdapters({ wakatime: true }).map((adapter) => adapter.id),
    ).toEqual(["wakatime"]);
    expect(() => integrationAdapters({ leetcode: true })).toThrow();
  });
});
describe("credential storage helper", () => {
  it("round-trips credentials with unique envelopes and supports key rotation", () => {
    const keys = {
      old: Buffer.alloc(32, 1).toString("base64"),
      next: Buffer.alloc(32, 2).toString("base64"),
    };
    const old = createCredentialVault(keys, "old"),
      next = createCredentialVault(keys, "next");
    const sealed = old.seal("test-refresh-token", userId, connection.id);
    expect(next.open(sealed, userId, connection.id)).toBe("test-refresh-token");
    expect(old.seal("test-refresh-token", userId, connection.id)).not.toEqual(
      sealed,
    );
    expect(JSON.stringify(sealed)).not.toContain("test-refresh-token");
    expect(() =>
      next.open(sealed, "33333333-3333-4333-8333-333333333333", connection.id),
    ).toThrow("Unable to open");
    expect(() => createCredentialVault({}, "missing")).toThrow(
      "Credential key unavailable",
    );
  });
});
