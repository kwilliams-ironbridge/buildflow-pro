# BuildFlow Printful MCP connector

A remote MCP server on Cloudflare Workers that exposes the Printful print-on-demand API as tools.
Works as a claude.ai custom connector, in Claude Code, and in Jarvis or any MCP client that speaks Streamable HTTP.

Cost to run: $0. Cloudflare Workers free tier covers this many times over.

## Tools (23)

| Area | Tools |
| --- | --- |
| Store | `printful_get_store`, `printful_list_store_products`, `printful_get_store_product`, `printful_create_store_product`, `printful_update_store_product`, `printful_delete_store_product` |
| Catalog | `printful_search_catalog`, `printful_get_catalog_product`, `printful_get_catalog_variant`, `printful_list_categories`, `printful_get_print_files` |
| Mockups | `printful_create_mockup_task`, `printful_get_mockup_task` |
| Files | `printful_add_file` |
| Orders | `printful_list_orders`, `printful_get_order`, `printful_update_order`, `printful_estimate_order_costs`, `printful_calculate_shipping`, `printful_create_order`, `printful_confirm_order`, `printful_cancel_order` |
| Reference | `printful_list_countries` |

Store type note: `printful_list_store_products` and `printful_get_store_product` work for both Manual/API stores and platform-linked stores (Shopify, Etsy). Create, update, and delete store product tools are Manual/API only. For a Shopify-linked store, manage listings in Shopify through the Printful app.

Money safety: `printful_create_order` makes a **draft** unless `confirm: true`. Only `printful_confirm_order` and `confirm: true` charge the Printful account. Delete and cancel tools require a `confirm: true` latch.

## One-time setup (about 10 minutes)

1. **Printful token.** developers.printful.com, Your tokens, Add token. Scopes: `products`, `orders`, `files`, `mockup_generator`, `stores` (read). Copy it once, it is not shown again.
2. **Cloudflare login.** `npx wrangler login` (opens a browser).
3. **Secrets.** From this folder:
   ```sh
   npm install
   npx wrangler secret put PRINTFUL_TOKEN     # paste the Printful token
   npx wrangler secret put MCP_AUTH_TOKEN     # any long random string, e.g. openssl rand -hex 32
   ```
   If your Printful token spans several stores, also set `PRINTFUL_STORE_ID` in `wrangler.jsonc`.
4. **Deploy.**
   ```sh
   npx wrangler deploy
   ```
   Wrangler prints the URL, like `https://buildflow-printful-mcp.<you>.workers.dev`.
5. **Verify.** Open that URL in a browser. You should see `"ok": true` and both secrets reported as configured.

## Connect a client

The MCP endpoint is `<worker-url>/mcp`. Two ways to authenticate:

- Header: `Authorization: Bearer <MCP_AUTH_TOKEN>`
- Path, for clients that cannot send headers: `<worker-url>/mcp/<MCP_AUTH_TOKEN>`

**claude.ai (web and mobile):** Settings, Connectors, Add custom connector. Name `Printful`, URL `https://<worker-url>/mcp/<MCP_AUTH_TOKEN>`. Leave OAuth fields blank. Then enable it in a chat.

**Claude Code:**
```sh
claude mcp add --transport http printful https://<worker-url>/mcp --header "Authorization: Bearer <MCP_AUTH_TOKEN>"
```

**Jarvis or any MCP client config:**
```json
{
  "mcpServers": {
    "printful": {
      "type": "http",
      "url": "https://<worker-url>/mcp",
      "headers": { "Authorization": "Bearer <MCP_AUTH_TOKEN>" }
    }
  }
}
```

## Develop and test

```sh
cp .dev.vars.example .dev.vars   # fill in tokens, or leave dummies to test the protocol only
npm run dev                      # http://localhost:8787
npm test                         # MCP handshake, auth, tool list, error surfacing
npm run typecheck
```

## Layout

- `src/index.ts` Worker entry, auth gate, MCP transport (stateless Streamable HTTP)
- `src/tools.ts` tool definitions
- `src/printful.ts` Printful API v1 client
- `test/smoke.mjs` protocol smoke test
