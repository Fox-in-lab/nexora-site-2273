// Fotografias das casas (backoffice): carregar, sugerir a divisão com IA, dar nome e guardar no D1.
// Rotas HTTP simples porque transportam imagens. Só funcionam na Cloudflare (D1 e Workers AI).
import type { Hono } from "hono";
import { auth, adminEmail } from "../auth";

type Env = { DB?: any; AI?: any };

async function isAdmin(headers: Headers) {
  let s;
  try { s = await auth.api.getSession({ headers }); }
  catch { const h = new Headers(headers); h.delete("authorization"); s = await auth.api.getSession({ headers: h }); }
  return !!s && s.user.email.toLowerCase() === adminEmail && !!s.user.emailVerified;
}

const b64 = (s: string) => Uint8Array.from(atob(s.replace(/^data:[^,]+,/, "")), (c) => c.charCodeAt(0));
const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/* etiquetas do modelo de imagem (ImageNet) que apontam para um tipo de divisão */
const KINDS: [string, string[], RegExp][] = [
  ["quarto", ["quarto", "suite", "dormitorio"], /four-poster|quilt|pillow|wardrobe|crib|cradle|bassinet|sleeping bag/],
  ["banho", ["banho", "wc", "lavabo"], /bathtub|shower|toilet|washbasin|medicine chest|soap|towel|tub/],
  ["cozinha", ["cozinha", "kitchenette"], /stove|microwave|refrigerator|dishwasher|espresso|toaster|wok|frying pan|dutch oven|plate rack|china cabinet|coffeepot|teapot|kitchen|caldron|crock pot/],
  ["jantar", ["jantar", "refeic"], /dining table|restaurant/],
  ["sala", ["sala", "estar", "living"], /studio couch|sofa|rocking chair|fire screen|home theater|television|entertainment center|bookcase|library|window shade|lampshade|table lamp|desk/],
  ["escada", ["escada", "patamar"], /banister|staircase/],
  ["entrada", ["entrada", "hall", "corredor"], /doormat|sliding door|turnstile/],
  ["piscina", ["piscina"], /swimming|pool|lakeside|sandbar/],
  ["exterior", ["exterior", "jardim", "terraco", "varanda", "patio", "fachada", "quintal"], /patio|terrace|picket fence|worm fence|stone wall|greenhouse|barn|boathouse|valley|alp|cliff|mountain|park bench|hay|church|castle|monastery|palace|thatch|tile roof|maze/],
];

function roomFor(kind: string, rooms: string[]) {
  const k = KINDS.find((x) => x[0] === kind);
  if (!k) return null;
  return rooms.find((r) => k[1].some((w) => norm(r).includes(w))) ?? null;
}

async function classify(env: Env, img: Uint8Array, rooms: string[]) {
  if (!env.AI) return { room: null, conf: 0, via: "sem IA" };
  // 1) modelo de visão com as divisões desta casa
  try {
    const prompt =
      `This is a photo of a holiday rental house. Which one of these areas does it show? ` +
      `Options: ${rooms.join("; ")}. Answer with exactly one option, copied as written.`;
    const r = await env.AI.run("@cf/llava-hf/llava-1.5-7b-hf", { image: [...img], prompt, max_tokens: 24 });
    const t = norm(String(r?.description ?? r?.response ?? ""));
    const hit = rooms
      .map((x) => ({ x, n: norm(x) }))
      .sort((a, b) => b.n.length - a.n.length)
      .find((o) => t.includes(o.n));
    if (hit) return { room: hit.x, conf: 0.7, via: "IA (visão)" };
    for (const [kind, words] of KINDS)
      if (words.some((w) => t.includes(w))) {
        const room = roomFor(kind, rooms);
        if (room) return { room, conf: 0.55, via: "IA (visão)" };
      }
  } catch {
    /* segue para o classificador simples */
  }
  // 2) classificador de imagem, com as etiquetas traduzidas para divisões
  try {
    const out: { label: string; score: number }[] = await env.AI.run("@cf/microsoft/resnet-50", { image: [...img] });
    const score: Record<string, number> = {};
    for (const { label, score: s } of out ?? []) {
      const l = label.toLowerCase();
      for (const [kind, , re] of KINDS) if (re.test(l)) score[kind] = (score[kind] ?? 0) + s;
    }
    const best = Object.entries(score).sort((a, b) => b[1] - a[1]);
    for (const [kind, s] of best) {
      const room = roomFor(kind, rooms);
      if (room) return { room, conf: Math.min(0.9, 0.35 + s), via: "IA (objetos)" };
    }
  } catch {
    /* sem sugestão */
  }
  return { room: null, conf: 0, via: "IA sem certeza" };
}

const uid = () => crypto.randomUUID();

export function registerPhotos(app: Hono<any>) {
  app.use("/api/photos/*", async (c, next) => {
    if (!(await isAdmin(c.req.raw.headers))) return c.json({ error: "Inicia sessão para continuar." }, 401);
    if (!(c.env as Env)?.DB) return c.json({ error: "Esta ferramenta só funciona no site publicado." }, 503);
    await next();
  });

  app.get("/api/photos/houses", async (c) => {
    const db = (c.env as Env).DB;
    const h = await db.prepare("SELECT name, rooms FROM photo_houses ORDER BY updated_at DESC").all();
    const n = await db.prepare("SELECT house, COUNT(*) AS n FROM photos GROUP BY house").all();
    const count = Object.fromEntries((n.results ?? []).map((r: any) => [r.house, r.n]));
    return c.json((h.results ?? []).map((r: any) => ({ name: r.name, rooms: JSON.parse(r.rooms), count: count[r.name] ?? 0 })));
  });

  app.put("/api/photos/houses", async (c) => {
    const { name, rooms } = await c.req.json();
    const clean = [...new Set((rooms ?? []).map((r: string) => String(r).trim()).filter(Boolean))].slice(0, 40);
    if (!String(name ?? "").trim() || !clean.length) return c.json({ error: "Indica o nome da casa e pelo menos uma divisão." }, 400);
    await (c.env as Env).DB.prepare(
      "INSERT INTO photo_houses (name, rooms, updated_at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET rooms = excluded.rooms, updated_at = excluded.updated_at",
    )
      .bind(String(name).trim(), JSON.stringify(clean), Date.now())
      .run();
    return c.json({ ok: true });
  });

  app.get("/api/photos/list", async (c) => {
    const house = c.req.query("house") ?? "";
    const r = await (c.env as Env).DB.prepare(
      "SELECT id, house, room, name, w, h, size, ai_room, ai_conf, created_at FROM photos WHERE house = ? ORDER BY room, name",
    )
      .bind(house)
      .all();
    return c.json(r.results ?? []);
  });

  app.post("/api/photos/classify", async (c) => {
    const { image, rooms } = await c.req.json();
    if (!image || !Array.isArray(rooms) || !rooms.length) return c.json({ room: null, conf: 0, via: "sem dados" });
    return c.json(await classify(c.env as Env, b64(image), rooms.map(String)));
  });

  app.post("/api/photos/upload", async (c) => {
    const { house, room, name, data, w, h, aiRoom, aiConf } = await c.req.json();
    if (!house || !room || !name || !data) return c.json({ error: "Faltam dados da fotografia." }, 400);
    const bytes = b64(data);
    if (bytes.length > 1_800_000) return c.json({ error: "Fotografia demasiado grande." }, 413);
    const id = uid();
    await (c.env as Env).DB.prepare(
      "INSERT INTO photos (id, house, room, name, mime, w, h, size, ai_room, ai_conf, data, created_at) VALUES (?, ?, ?, ?, 'image/jpeg', ?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, house, room, name, w ?? null, h ?? null, bytes.length, aiRoom ?? null, aiConf ?? null, bytes, Date.now())
      .run();
    return c.json({ id });
  });

  app.patch("/api/photos/item/:id", async (c) => {
    const { room, name } = await c.req.json();
    await (c.env as Env).DB.prepare("UPDATE photos SET room = COALESCE(?, room), name = COALESCE(?, name) WHERE id = ?")
      .bind(room ?? null, name ?? null, c.req.param("id"))
      .run();
    return c.json({ ok: true });
  });

  app.delete("/api/photos/item/:id", async (c) => {
    await (c.env as Env).DB.prepare("DELETE FROM photos WHERE id = ?").bind(c.req.param("id")).run();
    return c.json({ ok: true });
  });

  app.get("/api/photos/file/:id", async (c) => {
    const r = await (c.env as Env).DB.prepare("SELECT name, mime, data FROM photos WHERE id = ?").bind(c.req.param("id")).first();
    if (!r) return c.json({ error: "Não encontrada." }, 404);
    const body = r.data instanceof ArrayBuffer ? new Uint8Array(r.data) : new Uint8Array(r.data as number[]);
    return new Response(body, {
      headers: { "content-type": r.mime, "cache-control": "private, max-age=3600", "content-disposition": `inline; filename="${r.name}"` },
    });
  });
}
