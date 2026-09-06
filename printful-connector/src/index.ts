/**
 * BuildFlow Printful MCP connector.
 * A remote MCP server (Streamable HTTP) running on Cloudflare Workers that exposes
 * the Printful print-on-demand API as tools for Claude, Jarvis, or any MCP client.
 *
 * Endpoints
 *   GET  /            health + connection instructions
 *   POST /mcp         MCP endpoint (Authorization: Bearer <MCP_AUTH_TOKEN>)
 *   POST /mcp/<key>   MCP endpoint for clients that cannot send headers (key = MCP_AUTH_TOKEN)
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Printful } from "./printful.js";
import { registerPrintfulTools } from "./tools.js";

export interface Env {
  PRINTFUL_TOKEN: string;
  MCP_AUTH_TOKEN: string;
  PRINTFUL_STORE_ID?: string;
}

const SERVER_INFO = { name: "buildflow-printful", version: "1.0.0" };

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function extractKey(request: Request, url: URL): string | null {
  const auth = request.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) return auth.slice(7).trim();
  const m = url.pathname.match(/^\/mcp\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

async function handleMcp(request: Request, env: Env): Promise<Response> {
  const server = new McpServer(SERVER_INFO, {
    instructions:
      "Printful print-on-demand tools for the BuildFlow store. " +
      "Read tools are safe. printful_create_order defaults to a draft. " +
      "Only printful_confirm_order and confirm=true spend money; ask the human before using them.",
  });
  registerPrintfulTools(server, new Printful(env));

  // Stateless: one server + transport per request. Right fit for Workers.
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  await server.connect(transport);
  // Do not close the transport here: the response body streams after this returns.
  return transport.handleRequest(request);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/" || url.pathname === "/health") {
      return json({
        ok: true,
        name: SERVER_INFO.name,
        version: SERVER_INFO.version,
        mcp_endpoint: `${url.origin}/mcp`,
        auth: "Authorization: Bearer <MCP_AUTH_TOKEN>, or POST to /mcp/<MCP_AUTH_TOKEN>",
        configured: { printful_token: Boolean(env.PRINTFUL_TOKEN), mcp_auth_token: Boolean(env.MCP_AUTH_TOKEN) },
      });
    }

    if (!url.pathname.startsWith("/mcp")) return json({ error: "not found" }, 404);

    // Fail closed. An unprotected endpoint would expose the store to anyone with the URL.
    if (!env.MCP_AUTH_TOKEN) {
      return json({ error: "Server misconfigured: MCP_AUTH_TOKEN secret is not set" }, 503);
    }
    const key = extractKey(request, url);
    if (!key || !timingSafeEqual(key, env.MCP_AUTH_TOKEN)) {
      return json({ error: "unauthorized" }, 401, { "www-authenticate": "Bearer" });
    }
    if (!env.PRINTFUL_TOKEN) {
      return json({ error: "Server misconfigured: PRINTFUL_TOKEN secret is not set" }, 503);
    }

    // The SDK transport handles POST (messages), GET (SSE stream), DELETE (session end).
    return handleMcp(request, env);
  },
} satisfies ExportedHandler<Env>;
