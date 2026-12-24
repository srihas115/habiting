import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import {
  signMobileToken,
  GOOGLE_ISSUER,
} from "../../../server/auth/mobile-token";
import {
  applyCommand,
  emptyTracker,
  type TrackerData,
} from "../../../features/local-tracker/model";
import {
  CloudError,
  type CloudMutation,
} from "../../../features/cloud-tracker/contracts";

const mocks = vi.hoisted(() => ({ read: vi.fn(), mutate: vi.fn() }));
vi.mock("../../../server/cloud/repository", () => ({
  cloudRepository: () => mocks,
}));
const { POST, GET, DELETE } = await import("./route");
const origin = "http://127.0.0.1:3000";
const secret = "synthetic-mcp-secret-at-least-32-characters";
const now = new Date("2026-12-23T18:00:00Z");
let data: TrackerData;
let receipts: Map<string, string>;
let revision: number;
function document() {
  return {
    accountId: "synthetic",
    revision,
    data,
    serverTime: now.toISOString(),
  };
}
function auth(subject = "owner-A") {
  return `Bearer ${signMobileToken({ iss: GOOGLE_ISSUER, sub: subject }, { secret })}`;
}
function req(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(`${origin}/api/mcp`, {
    method: "POST",
    headers: {
      authorization: auth(),
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
async function rpc(
  method: string,
  params?: unknown,
  headers?: Record<string, string>,
) {
  return (
    await POST(req({ jsonrpc: "2.0", id: 7, method, params }, headers))
  ).json();
}
const call = (name: string, args: unknown) =>
  rpc("tools/call", { name, arguments: args });
const write = () => ({ requestId: randomUUID(), expectedToday: "2026-12-23" });
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.clearAllMocks();
  vi.stubEnv("NEXTAUTH_URL", origin);
  vi.stubEnv("NEXTAUTH_SECRET", secret);
  vi.stubEnv(
    "GOOGLE_CLIENT_ID",
    "1234567890-syntheticclientid01.apps.googleusercontent.com",
  );
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "synthetic-client-secret");
  data = emptyTracker("America/Chicago", now);
  receipts = new Map();
  revision = 0;
  mocks.read.mockImplementation(async () => document());
  // Synthetic command/receipt fixture. Actual SQL isolation is covered separately.
  mocks.mutate.mockImplementation(
    async (_identity, mutation: CloudMutation) => {
      const fingerprint = JSON.stringify(mutation);
      if (receipts.has(mutation.requestId)) {
        if (receipts.get(mutation.requestId) !== fingerprint)
          throw new CloudError(409, "Request ID already used.");
        return document();
      }
      if (mutation.type === "command") {
        data = applyCommand(data, mutation.command, { now, id: randomUUID });
        revision++;
        receipts.set(mutation.requestId, fingerprint);
      }
      return document();
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("MCP authorization and Streamable HTTP", () => {
  it("supports the current per-request protocol alongside legacy initialization", async () => {
    const meta = {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { name: "synthetic", version: "1" },
      "io.modelcontextprotocol/clientCapabilities": {},
    };
    const modernRequest = (
      method: string,
      params: Record<string, unknown> = {},
      headers: Record<string, string> = {},
    ) =>
      req(
        { jsonrpc: "2.0", id: 10, method, params: { ...params, _meta: meta } },
        {
          "mcp-protocol-version": "2026-07-28",
          "mcp-method": method,
          ...(typeof params.name === "string"
            ? { "mcp-name": params.name }
            : {}),
          ...headers,
        },
      );
    const discover = await (
      await POST(modernRequest("server/discover"))
    ).json();
    expect(discover.result).toMatchObject({
      resultType: "complete",
      supportedVersions: [
        "2026-07-28",
        "2025-11-25",
        "2025-06-18",
        "2025-03-26",
      ],
    });
    const read = await (
      await POST(
        modernRequest("tools/call", {
          name: "get_today_summary",
          arguments: {},
        }),
      )
    ).json();
    expect(read.result.resultType).toBe("complete");
    expect(read.result.structuredContent.scorePercent).toBeNull();
    const mismatch = await POST(
      modernRequest(
        "tools/call",
        { name: "get_today_summary" },
        { "mcp-name": "create_habit" },
      ),
    );
    expect(mismatch.status).toBe(400);
    expect((await mismatch.json()).error.code).toBe(-32020);
    expect(
      (await POST(modernRequest("tools/list", {}, { "mcp-method": "wrong" })))
        .status,
    ).toBe(400);
    expect((await POST(modernRequest("unknown"))).status).toBe(404);
    expect(
      (
        await POST(
          modernRequest("tools/list", {}, { "mcp-protocol-version": "" }),
        )
      ).status,
    ).toBe(400);
    const unsupported = await POST(
      req(
        { jsonrpc: "2.0", id: 4, method: "ping" },
        { "mcp-protocol-version": "2099-01-01" },
      ),
    );
    expect((await unsupported.json()).error).toMatchObject({
      code: -32022,
      data: { requested: "2099-01-01" },
    });
  });
  it("requires bearer auth on discovery, calls and optional streams; rejects cross origins", async () => {
    const body = { jsonrpc: "2.0", id: 1, method: "tools/list" };
    for (const authorization of [
      "",
      "Bearer bad",
      `Bearer ${signMobileToken({ iss: GOOGLE_ISSUER, sub: "A" }, { secret, now: now.getTime() - 120000, ttlSeconds: 60 })}`,
    ]) {
      const response = await POST(req(body, { authorization }));
      expect(response.status).toBe(401);
      expect(response.headers.get("www-authenticate")).toContain("Bearer");
      expect(response.headers.get("cache-control")).toContain("no-store");
    }
    for (const handler of [GET, DELETE]) {
      expect((await handler(new NextRequest(`${origin}/api/mcp`))).status).toBe(
        401,
      );
      expect(
        (
          await handler(
            new NextRequest(`${origin}/api/mcp`, {
              headers: { authorization: auth() },
            }),
          )
        ).status,
      ).toBe(405);
    }
    expect(
      (await POST(req(body, { origin: "https://other.test" }))).status,
    ).toBe(403);
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("negotiates versions, discovers annotated schemas and accepts notifications without writes", async () => {
    const init = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "synthetic", version: "1" },
    });
    expect(init.result.protocolVersion).toBe("2025-06-18");
    const fallback = await rpc("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: {},
    });
    expect(fallback.result.protocolVersion).toBe("2025-11-25");
    const list = await rpc("tools/list");
    expect(list.result.tools).toHaveLength(6);
    expect(
      list.result.tools.find(
        (t: { name: string }) => t.name === "get_progress_overview",
      ).annotations.readOnlyHint,
    ).toBe(true);
    expect(
      list.result.tools.find((t: { name: string }) => t.name === "log_habit")
        .inputSchema.required,
    ).toContain("requestId");
    expect((await rpc("ping")).result).toEqual({});
    const notification = await POST(
      req({
        jsonrpc: "2.0",
        method: "tools/call",
        params: { name: "create_habit" },
      }),
    );
    expect(notification.status).toBe(202);
    expect(await notification.text()).toBe("");
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
  it("rejects malformed envelopes, batches, bad transport headers and oversized streamed bodies", async () => {
    for (const body of [
      null,
      [],
      { id: 1, method: "ping" },
      { jsonrpc: "2.0", id: null, method: "ping" },
    ])
      expect((await POST(req(body))).status).toBe(400);
    expect((await POST(req({}, { "content-type": "text/plain" }))).status).toBe(
      415,
    );
    expect((await POST(req({}, { accept: "application/json" }))).status).toBe(
      406,
    );
    expect(
      (await POST(req({}, { "mcp-protocol-version": "unknown" }))).status,
    ).toBe(400);
    expect((await POST(req({ padding: "x".repeat(65537) }))).status).toBe(413);
    const invalid = req({});
    vi.spyOn(invalid, "body", "get").mockReturnValue(
      new ReadableStream({
        start(c) {
          c.enqueue(new TextEncoder().encode("{"));
          c.close();
        },
      }),
    );
    expect((await (await POST(invalid)).json()).error.code).toBe(-32700);
    expect((await rpc("unknown")).error.code).toBe(-32601);
    expect((await call("unknown", {})).error.code).toBe(-32602);
  });
  it("derives account context only from each verified bearer and rejects forged owner arguments", async () => {
    for (const subject of ["owner-A", "owner-B"]) {
      await rpc(
        "tools/call",
        { name: "get_today_summary", arguments: {} },
        { authorization: auth(subject) },
      );
      expect(mocks.read).toHaveBeenLastCalledWith({
        issuer: GOOGLE_ISSUER,
        subject,
      });
    }
    expect(
      (await call("get_today_summary", { subject: "owner-B" })).result.isError,
    ).toBe(true);
    expect(mocks.mutate).not.toHaveBeenCalled();
  });
});

describe("MCP habit and quit tools", () => {
  it("logs checkboxes with desired state and the caller's version, preserving retry identity", async () => {
    await call("create_habit", { ...write(), name: "Synthetic checkbox" });
    const habit = data.habits[0].id;
    const input = {
      ...write(),
      habit,
      date: "2026-12-23",
      delta: 1,
      expectedVersion: 0,
    };
    await call("log_habit", input);
    await call("log_habit", input);
    expect(data.progress[0]).toMatchObject({ count: 1, version: 1 });
    const read = (await call("get_today_summary", {})).result.structuredContent
      .habits[0];
    expect(read.progressVersion).toBe(1);
    const missingVersion = { ...write(), habit, date: "2026-12-23", delta: -1 };
    expect((await call("log_habit", missingVersion)).result.isError).toBe(true);
    await call("log_habit", { ...missingVersion, expectedVersion: 1 });
    expect(data.progress[0].count).toBe(0);
  });
  it("preserves empty eligibility, full scoring precision and dated targets", async () => {
    expect(
      (await call("get_today_summary", {})).result.structuredContent
        .scorePercent,
    ).toBeNull();
    const entries = [
      [3, 2],
      [10, 9],
      [1, 1],
      [1, 0],
    ];
    for (const [target, count] of entries) {
      await call("create_habit", {
        ...write(),
        name: `Synthetic ${target}-${count}`,
        trackingType: "counter",
        target,
      });
      const habit = data.habits.at(-1)!;
      for (let i = 0; i < count; i++)
        await call("log_habit", {
          ...write(),
          habit: habit.id,
          delta: 1,
          date: "2026-12-23",
        });
    }
    expect(
      (await call("get_today_summary", {})).result.structuredContent
        .scorePercent,
    ).toBeCloseTo(64.16666666666667, 12);
    await call("log_habit", {
      ...write(),
      habit: data.habits[1].id,
      delta: 1,
      date: "2026-12-23",
    });
    expect(
      (await call("get_today_summary", {})).result.structuredContent
        .scorePercent,
    ).toBeCloseTo(66.66666666666667, 12);
    const history = (await call("get_progress_overview", { days: 2 })).result
      .structuredContent.dailyHistory;
    expect(history[1]).toMatchObject({
      date: "2026-12-22",
      scorePercent: null,
      total: 0,
    });
  });
  it("deduplicates retries and prevents ambiguous names and malformed writes", async () => {
    const input = {
      ...write(),
      name: "Synthetic reading",
      trackingType: "counter",
      target: 3,
    };
    await call("create_habit", input);
    await call("create_habit", input);
    expect(data.habits).toHaveLength(1);
    const log = {
      ...write(),
      habit: data.habits[0].id,
      delta: 1,
      date: "2026-12-23",
    };
    await call("log_habit", log);
    await call("log_habit", log);
    expect(data.progress[0].count).toBe(1);
    expect(
      (await call("log_habit", { ...log, delta: -1 })).result.isError,
    ).toBe(true);
    await call("create_habit", { ...input, ...write() });
    expect(
      (
        await call("log_habit", {
          ...log,
          ...write(),
          habit: "synthetic READING",
        })
      ).result.isError,
    ).toBe(true);
    for (const args of [
      { ...write(), name: "" },
      { ...write(), name: "Test", target: 2 },
      { ...write(), name: "Test", trackingType: "counter", target: 1.5 },
      { ...write(), name: "Test", ownerId: "B" },
    ])
      expect((await call("create_habit", args)).result.isError).toBe(true);
    for (const date of ["2026-02-30", "bad"])
      expect((await call("get_today_summary", { date })).result.isError).toBe(
        true,
      );
    expect((await call("log_habit", { ...log, delta: 2 })).result.isError).toBe(
      true,
    );
    expect(
      (await call("get_progress_overview", { days: 61 })).result.isError,
    ).toBe(true);
  });
  it("uses the configured timezone and consecutive calendar labels across DST", async () => {
    vi.setSystemTime(new Date("2026-11-02T01:30:00Z"));
    const result = (await call("get_progress_overview", { days: 3 })).result
      .structuredContent;
    expect(result.today).toBe("2026-11-01");
    expect(result.dailyHistory.map((d: { date: string }) => d.date)).toEqual([
      "2026-11-01",
      "2026-10-31",
      "2026-10-30",
    ]);
  });
  it("reports presumed, pending and missed quit states and records explicit check-ins", async () => {
    await call("create_quit", { ...write(), name: "Synthetic automatic" });
    await call("create_quit", {
      ...write(),
      name: "Synthetic checkin",
      mode: "checkin",
    });
    let quits = (await call("get_progress_overview", {})).result
      .structuredContent.quits;
    expect(quits.map((q: { todayState: string }) => q.todayState)).toEqual([
      "presumed",
      "pending",
    ]);
    const args = {
      ...write(),
      quitId: data.quits![1].id,
      date: "2026-12-23",
      checked: true,
    };
    await call("check_in_quit", args);
    await call("check_in_quit", args);
    expect(data.quits![1].checkins).toEqual(["2026-12-23"]);
    vi.setSystemTime(new Date("2026-12-26T18:00:00Z"));
    quits = (await call("get_progress_overview", { days: 3 })).result
      .structuredContent.quits;
    expect(quits[1].recentDays[1].state).toBe("missed");
    expect(quits[1].todayState).toBe("pending");
    expect(quits[1].currentDays).toBe(0);
  });
  it("returns tool errors for uninitialized storage and redacts unexpected failures", async () => {
    mocks.read.mockResolvedValueOnce({ ...document(), data: null });
    expect((await call("get_today_summary", {})).result.isError).toBe(true);
    mocks.read.mockRejectedValueOnce(
      new Error("postgres://private:secret@host habit=PRIVATE"),
    );
    const result = await call("get_today_summary", {});
    expect(result.result.isError).toBe(true);
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
    expect(JSON.stringify(result)).not.toContain("secret");
  });
});
