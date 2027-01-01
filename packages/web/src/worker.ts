// Cloudflare Pages entry (_worker.js): /api/* runs the Hono API on D1, everything else is static.
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./api/database/schema";
import { setDb } from "./api/database";
import { schemaStatements } from "./d1-schema";
let schemaReady = false;

// Painéis das aplicações próprias. Cada uma é um worker à parte, com uma entrada privada que só este site alcança.
const PAINEIS: Record<string, string> = { "/pt/feedable/painel": "FEEDABLE", "/pt/askora/painel": "ASKORA" };
const recusa = (erro: string, status: number) => new Response(JSON.stringify({ erro }), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

async function painel(request: Request, env: Env, url: URL, base: string) {
  const app = env[PAINEIS[base]] as { fetch: (r: Request) => Promise<Response> } | undefined;
  if (!app) return recusa("Painel por ligar", 503);
  const resto = url.pathname.slice(base.length);
  if (!resto) return Response.redirect(url.origin + base + "/" + url.search, 308);
  const dados = resto.startsWith("/api/");
  if (dados) {
    if (!env.DB) return recusa("Base de dados por ligar", 503);
    if (request.method !== "GET" && request.headers.get("origin") !== url.origin) return recusa("Pedido recusado", 403);
    setDb(drizzle(env.DB, { schema }));
    await ensureSecrets(env, url.origin);
    const { auth, adminEmail } = await import("./api/auth");
    const s = await auth.api.getSession({ headers: request.headers }).catch(() => null);
    if (!s) return recusa("Sessão terminada", 401);
    if (s.user.email.toLowerCase() !== adminEmail || !s.user.emailVerified) return recusa("Esta conta não tem acesso", 403);
  } else if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
  const headers = new Headers(request.headers);
  headers.delete("cookie"); headers.delete("authorization");
  return app.fetch(new Request("https://app" + resto + url.search, { method: request.method, headers, body: dados && request.method !== "GET" ? await request.arrayBuffer() : undefined, redirect: "manual" }));
}

// Área dos clientes do Feedable. A sessão, as contas e os limites são da outra aplicação; aqui só passa o que lhe pertence.
const DO_CLIENTE = /^\/(feedable|reunioes|fonts|api)\/|^\/favicon\.svg$/;
async function clientes(request: Request, env: Env, url: URL) {
  const app = env.CLIENTES as { fetch: (r: Request) => Promise<Response> } | undefined, resto = url.pathname.slice(4);
  if (!app || !DO_CLIENTE.test(resto)) return new Response("Não encontrado", { status: 404 });
  const headers = new Headers(request.headers), sessao = /(?:^|;\s*)(__Host-nx=[a-f0-9]{64})/.exec(headers.get("cookie") ?? "")?.[1];
  headers.delete("cookie"); headers.delete("authorization");
  if (sessao) headers.set("cookie", sessao);
  const corpo = request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();
  return app.fetch(new Request(url.origin + resto + url.search, { method: request.method, headers, body: corpo, redirect: "manual" }));
}

type Env = { DB: any; ASSETS: { fetch: (r: Request) => Promise<Response> } } & Record<string, unknown>;
let app: { fetch: (r: Request, env?: unknown, ctx?: unknown) => Response | Promise<Response> } | undefined;

export default {
  async fetch(request: Request, env: Env, ctx: unknown) {
    const url = new URL(request.url);
    const base = Object.keys(PAINEIS).find((b) => url.pathname === b || url.pathname.startsWith(b + "/"));
    if (base) return painel(request, env, url, base);
    if (url.pathname.startsWith("/app/")) return clientes(request, env, url);
    // Propostas feitas nas Reuniões: quem tem a ligação vê a cópia publicada, sem sessão.
    if (url.pathname.startsWith("/pt/proposta/") && env.ASKORA) {
      if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
      return (env.ASKORA as { fetch: (r: Request) => Promise<Response> }).fetch(new Request("https://app" + url.pathname.slice(3)));
    }
    if (url.pathname === "/pt/brandward/painel" || url.pathname === "/pt/brandward/painel/") return Response.redirect(url.origin + "/pt/askora/painel/brandward/" + url.search, 302);
    if (url.pathname === "/pt/sayward/painel" || url.pathname === "/pt/sayward/painel/") return Response.redirect(url.origin + "/pt/askora/painel/sayward/" + url.search, 302);
    if (url.pathname === "/pt/reunioes" || url.pathname === "/pt/reunioes/") return Response.redirect(url.origin + "/pt/askora/painel/reunioes/" + url.search, 302);
    if (!url.pathname.startsWith("/api/") && !url.pathname.startsWith("/mcp/") && url.pathname !== "/configurar-conta") return env.ASSETS.fetch(request);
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
