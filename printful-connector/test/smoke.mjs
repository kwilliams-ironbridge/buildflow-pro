// Smoke test against a running `wrangler dev` (default http://localhost:8787).
// Usage: MCP_URL=http://localhost:8787 MCP_KEY=test-key-123 node test/smoke.mjs
const base = process.env.MCP_URL ?? "http://localhost:8787";
const key = process.env.MCP_KEY ?? "test-key-123";
const H = { "content-type": "application/json", accept: "application/json, text/event-stream" };

async function rpc(method, params, { auth = `Bearer ${key}`, path = "/mcp" } = {}) {
  const res = await fetch(base + path, {
    method: "POST",
    headers: { ...H, ...(auth ? { authorization: auth } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await res.text();
  // Streamable HTTP may answer as SSE; pull the JSON out of the data: line.
  const m = text.match(/^data: (.*)$/m);
  return { status: res.status, body: m ? JSON.parse(m[1]) : safeJson(text) };
}
const safeJson = (t) => { try { return JSON.parse(t); } catch { return t; } };
const init = { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "0" } };
let failures = 0;
const check = (name, cond, extra) => { console.log(`${cond ? "PASS" : "FAIL"} ${name}`); if (!cond) { failures++; if (extra) console.log("   ", extra); } };

const health = await (await fetch(base + "/")).json();
check("health endpoint", health.ok === true);

const noAuth = await rpc("initialize", init, { auth: null });
check("rejects missing key", noAuth.status === 401, noAuth);

const badAuth = await rpc("initialize", init, { auth: "Bearer wrong" });
check("rejects wrong key", badAuth.status === 401, badAuth);

const ok = await rpc("initialize", init);
check("initialize with bearer", ok.status === 200 && ok.body?.result?.serverInfo?.name === "buildflow-printful", ok);

const pathKey = await rpc("initialize", init, { auth: null, path: `/mcp/${key}` });
check("initialize with key in path", pathKey.status === 200 && !!pathKey.body?.result, pathKey);

const tools = await rpc("tools/list", {});
const names = (tools.body?.result?.tools ?? []).map((t) => t.name);
check(`tools/list returns tools (${names.length})`, names.length >= 20, names);
check("has printful_get_store", names.includes("printful_get_store"));

const call = await rpc("tools/call", { name: "printful_get_store", arguments: {} });
const txt = call.body?.result?.content?.[0]?.text ?? "";
// With a dummy token (or no egress) Printful rejects the call. The point is that the
// failure comes back as a readable tool error, not a protocol crash.
check("tool call surfaces Printful error cleanly", call.status === 200 && call.body?.result?.isError === true && /^Printful error \d{3}/.test(txt), txt);

console.log(failures ? `\n${failures} failure(s)` : "\nALL PASS");
process.exit(failures ? 1 : 0);
