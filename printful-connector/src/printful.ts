/**
 * Minimal Printful API v1 client for Cloudflare Workers.
 * Docs: https://developers.printful.com/docs/
 */
const BASE = "https://api.printful.com";

export interface PrintfulEnv {
  PRINTFUL_TOKEN: string;
  PRINTFUL_STORE_ID?: string;
}

export class PrintfulError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: unknown,
  ) {
    super(message);
  }
}

export type Query = Record<string, string | number | boolean | undefined | null>;

export class Printful {
  constructor(private env: PrintfulEnv) {
    if (!env.PRINTFUL_TOKEN) {
      throw new Error("PRINTFUL_TOKEN secret is not set on this Worker");
    }
  }

  private headers(): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.env.PRINTFUL_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "buildflow-printful-mcp/1.0",
    };
    if (this.env.PRINTFUL_STORE_ID) h["X-PF-Store-Id"] = this.env.PRINTFUL_STORE_ID;
    return h;
  }

  async request<T = unknown>(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    opts: { query?: Query; body?: unknown } = {},
  ): Promise<T> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(opts.query ?? {})) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
    const res = await fetch(url.toString(), {
      method,
      headers: this.headers(),
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    if (!res.ok) {
      const msg =
        json?.error?.message ?? json?.result ?? json?.message ?? `Printful ${method} ${path} failed`;
      throw new PrintfulError(`${res.status}: ${msg}`, res.status, json);
    }
    // Printful wraps payloads as { code, result, paging? }
    if (json && typeof json === "object" && "result" in json) {
      return (json.paging ? { result: json.result, paging: json.paging } : json.result) as T;
    }
    return json as T;
  }

  get<T = unknown>(path: string, query?: Query) {
    return this.request<T>("GET", path, { query });
  }
  post<T = unknown>(path: string, body?: unknown, query?: Query) {
    return this.request<T>("POST", path, { body, query });
  }
  put<T = unknown>(path: string, body?: unknown) {
    return this.request<T>("PUT", path, { body });
  }
  delete<T = unknown>(path: string) {
    return this.request<T>("DELETE", path);
  }
}
