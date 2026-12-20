// Análise de visitas da Nexora: recolha sem cookies (/api/t) e resumo para o backoffice (/api/analytics/summary).
// Não se guarda o IP: o visitante é um resumo (hash) do IP + navegador + dia, que muda todos os dias.
import type { Hono } from "hono";
import { auth, adminEmail } from "../auth";

async function isAdmin(headers: Headers) {
  let s;
  try { s = await auth.api.getSession({ headers }); }
  catch { const h = new Headers(headers); h.delete("authorization"); s = await auth.api.getSession({ headers: h }); }
  return !!s && s.user.email.toLowerCase() === adminEmail && !!s.user.emailVerified;
}

const cut = (v: unknown, n: number) => String(v ?? "").slice(0, n);
async function hash(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function source(ref: string, us: string, um: string, host: string) {
  if (us) return us.toLowerCase();
  if (!ref) return "direto";
  let h = "";
  try { h = new URL(ref).hostname.replace(/^www\.|^m\.|^l\.|^lm\./, ""); } catch { return "direto"; }
  if (!h || h.endsWith(host.replace(/^www\./, ""))) return "interno";
  if (/google\./.test(h)) return "google";
  if (/bing\.|duckduckgo|yahoo|ecosia/.test(h)) return "outros motores de busca";
  if (/instagram/.test(h)) return "instagram";
  if (/facebook|fb\.com|messenger/.test(h)) return "facebook";
  if (/whatsapp|wa\.me/.test(h)) return "whatsapp";
  if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot/.test(h)) return "assistentes de IA";
  if (/linkedin|lnkd/.test(h)) return "linkedin";
  if (/runable|pages\.dev/.test(h)) return "pré-visualização";
  return h;
}
const device = (ua: string, w: number) =>
  /ipad|tablet/i.test(ua) || (w >= 700 && w < 1100 && /android|mobile/i.test(ua)) ? "tablet" : /mobi|android|iphone/i.test(ua) || (w && w < 700) ? "telemóvel" : "computador";

export function registerAnalytics(app: Hono<any>) {
  app.post("/api/t", async (c) => {
    try {
      const env = c.env as any;
      const ua = c.req.header("user-agent") ?? "";
      if (/bot|crawl|spider|slurp|headless|preview|facebookexternalhit|whatsapp\//i.test(ua)) return c.body(null, 204);
      const d = JSON.parse(await c.req.text());
      const kind = ["v", "s", "c"].includes(d.k) ? d.k : "v";
      const ip = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for") ?? "";
      const day = new Date().toISOString().slice(0, 10);
      const salt = (globalThis as any).process?.env?.BETTER_AUTH_SECRET ?? "nx";
      const vid = await hash(`${salt}|${day}|${ip}|${ua}`);
      const host = new URL(c.req.url).hostname;
      const ref = cut(d.r, 300);
      const cf = (c.req.raw as any).cf ?? {};
      await env.DB.prepare(
        "INSERT INTO page_events (ts, vid, kind, path, title, ref, src, utm_m, utm_c, country, device, lang, extra, secs) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
      ).bind(
        Date.now(), vid, kind, cut(kind === "s" ? d.p2 : d.p, 200), cut(d.t, 120), kind === "v" ? ref : "",
        kind === "v" ? source(ref, cut(d.us, 40), cut(d.um, 40), host) : "", cut(d.um, 40), cut(d.uc, 60),
        cut(cf.country ?? c.req.header("cf-ipcountry"), 4), device(ua, Number(d.w) || 0), cut(d.l, 5), cut(d.x, 20),
        kind === "s" ? Math.min(3600, Math.max(0, Number(d.s) || 0)) : null
      ).run();
    } catch { /* uma visita perdida não pode partir nada */ }
    return c.body(null, 204);
  });

  app.get("/api/analytics/summary", async (c) => {
    if (!(await isAdmin(c.req.raw.headers))) return c.json({ error: "Sem acesso." }, 401);
    const env = c.env as any;
    const days = Math.min(365, Math.max(1, Number(c.req.query("days")) || 30));
    const since = Date.now() - days * 864e5;
    const { results } = await env.DB.prepare(
      "SELECT ts, vid, kind, path, title, src, utm_c, country, device, lang, extra, secs FROM page_events WHERE ts >= ? ORDER BY ts LIMIT 50000"
    ).bind(since).all();
    const rows = results as any[];
    // sessões: o mesmo visitante, com menos de 30 minutos entre páginas
    const sessions: { vid: string; start: number; end: number; src: string; pages: string[]; country: string; device: string; clicks: string[] }[] = [];
    const open = new Map<string, any>();
    const secsBy = new Map<string, number[]>();
    const add = (m: Map<string, number>, k: string, n = 1) => k && m.set(k, (m.get(k) ?? 0) + n);
    const views = new Map<string, number>(), titles = new Map<string, string>(), byDay = new Map<string, { v: number; vis: Set<string> }>();
    const srcs = new Map<string, number>(), countries = new Map<string, number>(), devices = new Map<string, number>();
    const entries = new Map<string, number>(), exits = new Map<string, number>(), steps = new Map<string, number>(), clicks = new Map<string, number>(), camps = new Map<string, number>();
    const visitors = new Set<string>();
    for (const r of rows) {
      if (r.kind === "s") { const a = secsBy.get(r.path) ?? []; a.push(r.secs); secsBy.set(r.path, a); continue; }
      let s = open.get(r.vid);
      if (!s || r.ts - s.end > 30 * 60e3) {
        s = { vid: r.vid, start: r.ts, end: r.ts, src: r.src || "direto", pages: [], country: r.country, device: r.device, clicks: [] };
        open.set(r.vid, s); sessions.push(s);
      }
      s.end = r.ts;
      if (r.kind === "c") { s.clicks.push(r.extra); add(clicks, r.extra); continue; }
      if (s.pages[s.pages.length - 1] !== r.path) s.pages.push(r.path);
      if (r.src && r.src !== "interno" && s.pages.length === 1) s.src = r.src;
      if (r.utm_c) add(camps, r.utm_c);
      visitors.add(r.vid);
      add(views, r.path); if (r.title) titles.set(r.path, r.title);
      const day = new Date(r.ts).toISOString().slice(0, 10);
      const dd = byDay.get(day) ?? { v: 0, vis: new Set() }; dd.v++; dd.vis.add(r.vid); byDay.set(day, dd);
    }
    for (const s of sessions) {
      if (!s.pages.length) continue;
      add(srcs, s.src); add(countries, s.country || "?"); add(devices, s.device);
      add(entries, s.pages[0]); add(exits, s.pages[s.pages.length - 1]);
      for (let i = 1; i < s.pages.length; i++) add(steps, `${s.pages[i - 1]} → ${s.pages[i]}`);
    }
    const real = sessions.filter((s) => s.pages.length);
    const top = (m: Map<string, number>, n = 12) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => ({ k, v }));
    const med = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
    const series: { day: string; views: number; visitors: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const day = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      const d = byDay.get(day); series.push({ day, views: d?.v ?? 0, visitors: d?.vis.size ?? 0 });
    }
    return c.json({
      days,
      totals: {
        views: [...views.values()].reduce((a, b) => a + b, 0),
        visitors: visitors.size,
        sessions: real.length,
        pagesPerSession: real.length ? +(real.reduce((a, s) => a + s.pages.length, 0) / real.length).toFixed(1) : 0,
        bounce: real.length ? Math.round((real.filter((s) => s.pages.length === 1).length / real.length) * 100) : 0,
        clicks: [...clicks.values()].reduce((a, b) => a + b, 0),
      },
      series,
      pages: top(views, 20).map((x) => ({ ...x, title: titles.get(x.k) ?? "", secs: med(secsBy.get(x.k) ?? []) })),
      sources: top(srcs), campaigns: top(camps), countries: top(countries), devices: top(devices),
      entries: top(entries, 8), exits: top(exits, 8), steps: top(steps, 15), clicks: top(clicks),
      recent: real.slice(-25).reverse().map((s) => ({ start: s.start, mins: Math.round((s.end - s.start) / 60e3), src: s.src, country: s.country, device: s.device, pages: s.pages, clicks: s.clicks })),
    });
  });
}
