// Cloudflare Pages entry (_worker.js): /api/* runs the Hono API on D1, everything else is static.
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./api/database/schema";
import { setDb } from "./api/database";
import { schemaStatements } from "./d1-schema";
let schemaReady = false;

type Env = { DB: any; ASSETS: { fetch: (r: Request) => Promise<Response> } } & Record<string, unknown>;
let app: { fetch: (r: Request, env?: unknown, ctx?: unknown) => Response | Promise<Response> } | undefined;

export default {
  async fetch(request: Request, env: Env, ctx: unknown) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/") && url.pathname !== "/configurar-conta") return env.ASSETS.fetch(request);
    if (!env.DB) return new Response(JSON.stringify({ error: "database not bound" }), { status: 503, headers: { "content-type": "application/json" } });
    setDb(drizzle(env.DB, { schema }));
    await ensureSecrets(env, url.origin);
    if (url.pathname === "/configurar-conta") return (await import("./setup-admin")).setupAdmin(request, env);
    app ??= (await import("./api/index")).default as any;
    return app!.fetch(request, env, ctx);
  },
};

// Secrets are generated inside the worker and kept in D1, so no person or tool ever handles them.
async function ensureSecrets(env: Env, origin: string) {
  if (!schemaReady) { await env.DB.batch(schemaStatements.map((q) => env.DB.prepare(q))); schemaReady = true; }
  const p = (globalThis as any).process?.env ?? {};
  if (!p.WEBSITE_URL || p.WEBSITE_URL === "undefined") p.WEBSITE_URL = String(env.WEBSITE_URL ?? origin);
  if (p.BETTER_AUTH_SECRET && p.SETUP_TOKEN) { env.SETUP_TOKEN ??= p.SETUP_TOKEN; return; }
  for (const name of ["BETTER_AUTH_SECRET", "SETUP_TOKEN"]) {
    if (p[name] || env[name]) { p[name] ??= env[name]; continue; }
    const fresh = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT OR IGNORE INTO app_secrets (name, value) VALUES (?, ?)").bind(name, fresh).run();
    const row = await env.DB.prepare("SELECT value FROM app_secrets WHERE name = ?").bind(name).first();
    p[name] = row.value;
  }
  env.SETUP_TOKEN ??= p.SETUP_TOKEN;
}
