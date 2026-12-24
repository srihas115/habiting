import assert from "node:assert/strict";
import { createServer } from "node:http";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { runBridge } from "./mcp-stdio.mjs";

test("stdio bridge forwards authenticated requests and suppresses notification responses", async () => {
  const received = [];
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const message = JSON.parse(raw);
    received.push({ message, headers: req.headers });
    if (!Object.hasOwn(message, "id")) {
      res.writeHead(202).end();
      return;
    }
    if (message.method === "fail") {
      res.writeHead(401).end("PRIVATE TOKEN MUST NOT LEAK");
      return;
    }
    if (message.method === "modern-error") {
      res.writeHead(400, { "content-type": "application/json" });
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          id: message.id,
          error: {
            code: -32022,
            message: "Unsupported protocol version",
            data: { supported: ["2026-07-28"] },
          },
        }),
      );
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(
      JSON.stringify({ jsonrpc: "2.0", id: message.id, result: { ok: true } }),
    );
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const input = new PassThrough();
    const output = new PassThrough();
    let text = "";
    output.on("data", (data) => {
      text += data.toString();
    });
    const running = runBridge({
      input,
      output,
      env: {
        HABITING_MCP_URL: `http://127.0.0.1:${server.address().port}/api/mcp`,
        HABITING_MCP_TOKEN: "synthetic-token",
      },
    });
    input.end(
      [
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
        JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }),
        "{",
        JSON.stringify({ jsonrpc: "2.0", id: 2, method: "fail" }),
        JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "modern-error",
          params: {
            _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" },
          },
        }),
      ].join("\n") + "\n",
    );
    await running;
    const messages = text
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.equal(messages.length, 4);
    assert.deepEqual(messages[0], {
      jsonrpc: "2.0",
      id: 1,
      result: { ok: true },
    });
    assert.equal(messages[1].error.code, -32700);
    assert.equal(messages[2].error.code, -32603);
    assert.equal(messages[3].error.code, -32022);
    assert.equal(received[3].headers["mcp-protocol-version"], "2026-07-28");
    assert.equal(received[3].headers["mcp-method"], "modern-error");
    assert.ok(!text.includes("PRIVATE"));
    assert.ok(!text.includes("synthetic-token"));
    assert.equal(received[0].headers.authorization, "Bearer synthetic-token");
    assert.equal(
      received[0].headers.accept,
      "application/json, text/event-stream",
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("stdio bridge rejects unsafe URLs, missing secrets and oversized messages", async () => {
  for (const url of [
    "http://example.test/api/mcp",
    "https://user:secret@example.test/api/mcp",
    "https://example.test/api/mcp?token=secret",
    "https://example.test/other",
  ]) {
    await assert.rejects(
      runBridge({
        env: { HABITING_MCP_URL: url, HABITING_MCP_TOKEN: "synthetic" },
      }),
    );
  }
  await assert.rejects(runBridge({ env: {} }));
  const input = new PassThrough();
  const running = runBridge({
    input,
    env: { HABITING_MCP_TOKEN: "synthetic" },
  });
  input.end("x".repeat(65537));
  await assert.rejects(running, /64 KiB/);
});
