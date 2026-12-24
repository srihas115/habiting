import { pathToFileURL } from "node:url";

/** No SDK, provider key or local data store: forwards MCP to the authenticated app. */
export async function runBridge({
  input = process.stdin,
  output = process.stdout,
  env = process.env,
} = {}) {
  const url = new URL(
    env.HABITING_MCP_URL || "https://habiting.vercel.app/api/mcp",
  );
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/api/mcp"
  )
    throw new Error(
      "Set HABITING_MCP_URL to an HTTPS /api/mcp endpoint (HTTP is allowed on loopback).",
    );
  const token = env.HABITING_MCP_TOKEN;
  if (!token || /\s/.test(token))
    throw new Error(
      "Set HABITING_MCP_TOKEN in the client’s private environment.",
    );
  const send = (value) => output.write(`${JSON.stringify(value)}\n`);
  let legacyVersion = "2025-06-18";
  async function forward(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      send({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Invalid JSON." },
      });
      return;
    }
    const valid =
      message &&
      !Array.isArray(message) &&
      message.jsonrpc === "2.0" &&
      typeof message.method === "string";
    if (!valid) {
      send({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid request." },
      });
      return;
    }
    const hasId = Object.hasOwn(message, "id");
    try {
      const protocolVersion =
        message.params?._meta?.["io.modelcontextprotocol/protocolVersion"] ??
        legacyVersion;
      const name = message.params?.name;
      const encodedName =
        typeof name === "string" &&
        (/[^\x20-\x7e]/.test(name) ||
          name.trim() !== name ||
          (name.startsWith("=?base64?") && name.endsWith("?=")))
          ? `=?base64?${Buffer.from(name).toString("base64")}?=`
          : name;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          "mcp-protocol-version": protocolVersion,
          "mcp-method": message.method,
          ...(encodedName ? { "mcp-name": encodedName } : {}),
        },
        body: JSON.stringify(message),
        redirect: "error",
        signal: AbortSignal.timeout(25000),
      });
      if (hasId) {
        const result = await response.json();
        if (
          result.jsonrpc !== "2.0" ||
          result.id !== message.id ||
          (!Object.hasOwn(result, "result") && !Object.hasOwn(result, "error"))
        )
          throw new Error("Invalid server response.");
        if (
          message.method === "initialize" &&
          typeof result.result?.protocolVersion === "string"
        )
          legacyVersion = result.result.protocolVersion;
        send(result);
      } else if (!response.ok) throw new Error("Request failed.");
    } catch {
      if (hasId)
        send({
          jsonrpc: "2.0",
          id: message.id,
          error: {
            code: -32603,
            message:
              "Habiting connection failed. Check the URL, token expiry and cloud storage. Retry writes with the same requestId and arguments.",
          },
        });
    }
  }
  let buffer = "";
  input.setEncoding("utf8");
  for await (const chunk of input) {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      if (Buffer.byteLength(line) > 65536)
        throw new Error("MCP input exceeds 64 KiB.");
      if (line.trim()) await forward(line);
    }
    if (Buffer.byteLength(buffer) > 65536)
      throw new Error("MCP input exceeds 64 KiB.");
  }
  if (buffer.trim()) await forward(buffer);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  runBridge().catch(() => {
    process.stderr.write(
      "Habiting MCP bridge stopped. Check its private environment and input size.\n",
    );
    process.exitCode = 1;
  });
}
