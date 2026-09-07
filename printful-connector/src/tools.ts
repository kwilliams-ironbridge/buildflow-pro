import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { Printful, PrintfulError } from "./printful.js";

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

function ok(data: unknown): ToolResult {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function fail(err: unknown): ToolResult {
  const text =
    err instanceof PrintfulError
      ? `Printful error ${err.message}\n${JSON.stringify(err.body, null, 2)}`
      : `Error: ${err instanceof Error ? err.message : String(err)}`;
  return { content: [{ type: "text", text }], isError: true };
}

/** Wrap a handler so API failures come back as tool errors instead of protocol errors. */
function guard<A>(fn: (args: A) => Promise<unknown>) {
  return async (args: A): Promise<ToolResult> => {
    try {
      return ok(await fn(args));
    } catch (e) {
      return fail(e);
    }
  };
}

/**
 * /store/products only works for Manual Order / API stores. Platform-linked stores
 * (Shopify, Etsy, ...) answer 400 there but serve the same data from /sync/products.
 */
async function storeOrSync<T>(pf: Printful, suffix: string, query?: Parameters<Printful["get"]>[1]): Promise<T> {
  try {
    return await pf.get<T>(`/store/products${suffix}`, query);
  } catch (e) {
    if (e instanceof PrintfulError && e.status === 400) return pf.get<T>(`/sync/products${suffix}`, query);
    throw e;
  }
}

const READ = { readOnlyHint: true, destructiveHint: false, openWorldHint: true };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };
const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, openWorldHint: true };

const paging = {
  offset: z.number().int().min(0).optional().describe("Pagination offset (default 0)"),
  limit: z.number().int().min(1).max(100).optional().describe("Page size, max 100 (default 20)"),
};

const recipient = z
  .object({
    name: z.string(),
    address1: z.string(),
    address2: z.string().optional(),
    city: z.string(),
    state_code: z.string().optional().describe("Required for US, CA, AU"),
    country_code: z.string().length(2).describe("ISO 2-letter, e.g. US"),
    zip: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().optional(),
  })
  .describe("Shipping recipient");

const orderItem = z
  .object({
    sync_variant_id: z.number().int().optional().describe("A variant from one of your store products"),
    variant_id: z.number().int().optional().describe("A raw catalog variant id (then files are required)"),
    quantity: z.number().int().min(1),
    retail_price: z.string().optional().describe("Retail price as a string, e.g. '24.99'"),
    files: z
      .array(z.object({ type: z.string().optional().describe("e.g. default, back, label_inside"), url: z.string().url() }))
      .optional()
      .describe("Print files. Needed when using variant_id instead of sync_variant_id"),
  })
  .describe("One order line");

export function registerPrintfulTools(server: McpServer, pf: Printful) {
  // ---------- Store ----------
  server.registerTool(
    "printful_get_store",
    {
      title: "Get store info",
      description: "Returns the connected Printful store (name, type, currency, id). Run this first to confirm the token works.",
      inputSchema: {},
      annotations: READ,
    },
    guard(async () => pf.get("/store")),
  );

  server.registerTool(
    "printful_list_store_products",
    {
      title: "List store products",
      description:
        "List sync products already in the Printful store (your listed merch). Supports search and paging. " +
        "Works for Manual/API stores and platform-linked stores (Shopify, Etsy).",
      inputSchema: { search: z.string().optional().describe("Filter by product name"), ...paging },
      annotations: READ,
    },
    guard(async ({ search, offset, limit }) => storeOrSync(pf, "", { search, offset, limit })),
  );

  server.registerTool(
    "printful_get_store_product",
    {
      title: "Get store product",
      description: "Get one sync product with all its variants, prices, and print files.",
      inputSchema: { id: z.number().int().describe("Sync product id") },
      annotations: READ,
    },
    guard(async ({ id }) => storeOrSync(pf, `/${id}`)),
  );

  server.registerTool(
    "printful_create_store_product",
    {
      title: "Create store product",
      description:
        "Create a new sync product (listing) in the Printful store from catalog variants plus design file URLs. " +
        "Use printful_search_catalog and printful_get_catalog_product first to pick variant ids. " +
        "Design files must be publicly reachable URLs (PNG recommended, 300 DPI). " +
        "Manual/API stores only. For a Shopify-linked store, create the listing in Shopify via the Printful app instead.",
      inputSchema: {
        name: z.string().describe("Product title"),
        thumbnail: z.string().url().optional().describe("Thumbnail image URL"),
        external_id: z.string().optional().describe("Your own id for this product"),
        variants: z
          .array(
            z.object({
              variant_id: z.number().int().describe("Catalog variant id"),
              retail_price: z.string().describe("Retail price as string, e.g. '29.99'"),
              external_id: z.string().optional(),
              files: z.array(
                z.object({
                  type: z.string().optional().describe("Placement, e.g. default (front), back, label_outside"),
                  url: z.string().url(),
                }),
              ),
              options: z.array(z.object({ id: z.string(), value: z.any() })).optional(),
            }),
          )
          .min(1),
      },
      annotations: WRITE,
    },
    guard(async ({ name, thumbnail, external_id, variants }) =>
      pf.post("/store/products", {
        sync_product: { name, thumbnail, external_id },
        sync_variants: variants,
      }),
    ),
  );

  server.registerTool(
    "printful_update_store_product",
    {
      title: "Update store product",
      description: "Rename a sync product, change its thumbnail, or replace its variants. Manual/API stores only.",
      inputSchema: {
        id: z.number().int().describe("Sync product id"),
        name: z.string().optional(),
        thumbnail: z.string().url().optional(),
        variants: z
          .array(
            z.object({
              id: z.number().int().optional().describe("Existing sync variant id to update"),
              variant_id: z.number().int().optional(),
              retail_price: z.string().optional(),
              files: z.array(z.object({ type: z.string().optional(), url: z.string().url() })).optional(),
            }),
          )
          .optional(),
      },
      annotations: WRITE,
    },
    guard(async ({ id, name, thumbnail, variants }) => {
      const body: Record<string, unknown> = {};
      if (name || thumbnail) body.sync_product = { name, thumbnail };
      if (variants) body.sync_variants = variants;
      return pf.put(`/store/products/${id}`, body);
    }),
  );

  server.registerTool(
    "printful_delete_store_product",
    {
      title: "Delete store product",
      description: "Permanently delete a sync product and all its variants from the Printful store. Manual/API stores only.",
      inputSchema: { id: z.number().int(), confirm: z.literal(true).describe("Must be true. Safety latch.") },
      annotations: DESTRUCTIVE,
    },
    guard(async ({ id }) => pf.delete(`/store/products/${id}`)),
  );

  // ---------- Catalog ----------
  server.registerTool(
    "printful_search_catalog",
    {
      title: "Search catalog",
      description:
        "Search Printful's product catalog (blank products you can print on). Returns id, title, brand, model, type. " +
        "Use the id with printful_get_catalog_product to see variants (sizes/colors) and print areas.",
      inputSchema: {
        query: z.string().optional().describe("Text match on title, brand, model, or type. Omit to list everything."),
        category_id: z.number().int().optional(),
        limit: z.number().int().min(1).max(200).optional().describe("Max results (default 50)"),
      },
      annotations: READ,
    },
    guard(async ({ query, category_id, limit }) => {
      const all = (await pf.get<any[]>("/products", { category_id })) ?? [];
      const q = query?.toLowerCase();
      const hits = q
        ? all.filter((p) =>
            [p.title, p.brand, p.model, p.type, p.type_name].some((s: unknown) =>
              String(s ?? "").toLowerCase().includes(q),
            ),
          )
        : all;
      return hits.slice(0, limit ?? 50).map((p) => ({
        id: p.id,
        title: p.title,
        brand: p.brand,
        model: p.model,
        type: p.type_name ?? p.type,
        variant_count: p.variant_count,
        image: p.image,
      }));
    }),
  );

  server.registerTool(
    "printful_get_catalog_product",
    {
      title: "Get catalog product",
      description: "Get one catalog product with every variant (size, color, price) and available print placements.",
      inputSchema: { id: z.number().int().describe("Catalog product id") },
      annotations: READ,
    },
    guard(async ({ id }) => pf.get(`/products/${id}`)),
  );

  server.registerTool(
    "printful_get_catalog_variant",
    {
      title: "Get catalog variant",
      description: "Get one catalog variant (a specific size and color) with its base price and availability.",
      inputSchema: { id: z.number().int().describe("Catalog variant id") },
      annotations: READ,
    },
    guard(async ({ id }) => pf.get(`/products/variant/${id}`)),
  );

  server.registerTool(
    "printful_list_categories",
    {
      title: "List catalog categories",
      description: "List catalog categories (t-shirts, hoodies, mugs, posters, etc.) for use with printful_search_catalog.",
      inputSchema: {},
      annotations: READ,
    },
    guard(async () => pf.get("/categories")),
  );

  server.registerTool(
    "printful_get_print_files",
    {
      title: "Get print file specs",
      description:
        "Get required print file dimensions and placements for a catalog product. Check this BEFORE generating a batch of designs.",
      inputSchema: { product_id: z.number().int() },
      annotations: READ,
    },
    guard(async ({ product_id }) => pf.get(`/mockup-generator/printfiles/${product_id}`)),
  );

  // ---------- Mockups ----------
  server.registerTool(
    "printful_create_mockup_task",
    {
      title: "Create mockup task",
      description:
        "Start generating product mockup images for a catalog product using your design URL. " +
        "Returns a task_key. Poll with printful_get_mockup_task. Rate limited by Printful (about 2 per minute for new stores).",
      inputSchema: {
        product_id: z.number().int(),
        variant_ids: z.array(z.number().int()).min(1),
        image_url: z.string().url().describe("Public URL of the design"),
        placement: z.string().optional().describe("e.g. front, back, default. Default: front"),
        format: z.enum(["jpg", "png"]).optional(),
      },
      annotations: WRITE,
    },
    guard(async ({ product_id, variant_ids, image_url, placement, format }) =>
      pf.post(`/mockup-generator/create-task/${product_id}`, {
        variant_ids,
        format: format ?? "jpg",
        files: [{ placement: placement ?? "front", image_url }],
      }),
    ),
  );

  server.registerTool(
    "printful_get_mockup_task",
    {
      title: "Get mockup task result",
      description: "Check a mockup generation task. When status is completed, returns mockup image URLs.",
      inputSchema: { task_key: z.string() },
      annotations: READ,
    },
    guard(async ({ task_key }) => pf.get("/mockup-generator/task", { task_key })),
  );

  // ---------- Files ----------
  server.registerTool(
    "printful_add_file",
    {
      title: "Add file to library",
      description: "Add a design file to the Printful file library from a public URL.",
      inputSchema: { url: z.string().url(), filename: z.string().optional(), type: z.string().optional() },
      annotations: WRITE,
    },
    guard(async ({ url, filename, type }) => pf.post("/files", { url, filename, type })),
  );

  // ---------- Orders ----------
  server.registerTool(
    "printful_list_orders",
    {
      title: "List orders",
      description: "List orders in the store. Filter by status: draft, pending, failed, canceled, inprocess, onhold, partial, fulfilled.",
      inputSchema: { status: z.string().optional(), ...paging },
      annotations: READ,
    },
    guard(async ({ status, offset, limit }) => pf.get("/orders", { status, offset, limit })),
  );

  server.registerTool(
    "printful_get_order",
    {
      title: "Get order",
      description: "Get one order with items, costs, shipments, and tracking.",
      inputSchema: { id: z.union([z.number().int(), z.string()]).describe("Order id or @external_id") },
      annotations: READ,
    },
    guard(async ({ id }) => pf.get(`/orders/${id}`)),
  );

  server.registerTool(
    "printful_estimate_order_costs",
    {
      title: "Estimate order costs",
      description: "Estimate product, shipping, and tax costs for an order without creating it.",
      inputSchema: { recipient, items: z.array(orderItem).min(1) },
      annotations: READ,
    },
    guard(async ({ recipient, items }) => pf.post("/orders/estimate-costs", { recipient, items })),
  );

  server.registerTool(
    "printful_calculate_shipping",
    {
      title: "Calculate shipping rates",
      description: "Get available shipping methods and prices for a destination and items.",
      inputSchema: {
        recipient: z.object({
          address1: z.string().optional(),
          city: z.string().optional(),
          country_code: z.string().length(2),
          state_code: z.string().optional(),
          zip: z.string().optional(),
        }),
        items: z.array(z.object({ variant_id: z.number().int(), quantity: z.number().int().min(1) })).min(1),
        currency: z.string().optional(),
      },
      annotations: READ,
    },
    guard(async ({ recipient, items, currency }) => pf.post("/shipping/rates", { recipient, items, currency })),
  );

  server.registerTool(
    "printful_create_order",
    {
      title: "Create order (draft)",
      description:
        "Create an order. Created as a DRAFT by default, which costs nothing. " +
        "Set confirm=true to submit it to fulfillment immediately, which charges the Printful wallet or card on file.",
      inputSchema: {
        recipient,
        items: z.array(orderItem).min(1),
        external_id: z.string().optional(),
        shipping: z.string().optional().describe("Shipping method id from printful_calculate_shipping, e.g. STANDARD"),
        confirm: z.boolean().optional().describe("true = submit for fulfillment now (charges money). Default false."),
      },
      annotations: WRITE,
    },
    guard(async ({ recipient, items, external_id, shipping, confirm }) =>
      pf.post("/orders", { recipient, items, external_id, shipping }, { confirm: confirm ? 1 : 0 }),
    ),
  );

  server.registerTool(
    "printful_update_order",
    {
      title: "Update order address or shipping",
      description:
        "Edit the recipient address, shipping method, or external id on an order that has not started production " +
        "(draft, pending, or on hold). Only the fields you pass are changed. " +
        "Use it to fix a split or misspelled address before the label prints.",
      inputSchema: {
        id: z.union([z.number().int(), z.string()]).describe("Order id or @external_id, e.g. @1008"),
        recipient: z
          .object({
            name: z.string().optional(),
            address1: z.string().optional(),
            address2: z.string().optional().describe("Pass an empty string to clear line 2"),
            city: z.string().optional(),
            state_code: z.string().optional(),
            country_code: z.string().length(2).optional(),
            zip: z.string().optional(),
            phone: z.string().optional(),
            email: z.string().optional(),
          })
          .optional(),
        shipping: z.string().optional().describe("Shipping method id, e.g. STANDARD"),
        external_id: z.string().optional(),
      },
      annotations: WRITE,
    },
    guard(async ({ id, recipient, shipping, external_id }) => {
      const current = await pf.get<any>(`/orders/${id}`);
      const body: Record<string, unknown> = {};
      if (recipient) body.recipient = { ...current.recipient, ...recipient };
      if (shipping) body.shipping = shipping;
      if (external_id) body.external_id = external_id;
      return pf.put(`/orders/${current.id}`, body);
    }),
  );

  server.registerTool(
    "printful_confirm_order",
    {
      title: "Confirm order (charges money)",
      description: "Submit a draft order for fulfillment. This charges the Printful account. Cannot be undone after production starts.",
      inputSchema: {
        id: z.union([z.number().int(), z.string()]),
        confirm: z.literal(true).describe("Must be true. Safety latch."),
      },
      annotations: DESTRUCTIVE,
    },
    guard(async ({ id }) => pf.post(`/orders/${id}/confirm`)),
  );

  server.registerTool(
    "printful_cancel_order",
    {
      title: "Cancel order",
      description: "Cancel a pending or draft order. Only works before fulfillment starts.",
      inputSchema: { id: z.union([z.number().int(), z.string()]), confirm: z.literal(true) },
      annotations: DESTRUCTIVE,
    },
    guard(async ({ id }) => pf.delete(`/orders/${id}`)),
  );

  // ---------- Reference ----------
  server.registerTool(
    "printful_list_countries",
    {
      title: "List countries",
      description: "List shipping countries and their state codes.",
      inputSchema: {},
      annotations: READ,
    },
    guard(async () => pf.get("/countries")),
  );
}
