// Subscrições da Nexora pelo site, com PayPal (conta PayPal da Nexora).
// Produtos disponíveis ou em piloto: subscrição mensal com 14 dias grátis (a 1.ª mensalidade só sai depois).
// Produtos em ensaio: reserva de lugar, sem pagamento. Preços sem IVA (regime de isenção).
// Chaves na Cloudflare (Pages, nexora-labs): PAYPAL_ENV (sandbox | live), PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID.
// Regra do Pedro: nada vai ao ar sem o ensaio completo em sandbox. Enquanto PAYPAL_ENV não for "live",
// a subscrição só abre com ?ensaio=1 e a página de preços fica fora dos motores de busca.
import type { Hono } from "hono";
import { auth, adminEmail } from "../auth";
export { TABELAS } from "./subscricoes-tabelas";
import { avisarNovo, confirmarCliente } from "./subscricoes-email";

type Modo = "subscrever" | "reservar" | "pedido";
export const CATALOGO: { id: string; nome: string; resumo: string; centimos: number; modo: Modo; unidade?: string; pagina?: string }[] = [
  { id: "site-assistente", nome: "Site com assistente", resumo: "Site em português e inglês, com assistente que responde e passa os pedidos para o seu email e WhatsApp.", centimos: 3900, modo: "subscrever", pagina: "/pt/solucoes/" },
  { id: "findable", nome: "Findable", resumo: "A sua casa encontrada e reservada pelos assistentes de IA, sem comissão.", centimos: 1900, modo: "subscrever", unidade: "por casa", pagina: "/pt/findable/" },
  { id: "redes", nome: "Redes do negócio", resumo: "8 publicações e 4 Reels por mês, feitos a partir das suas fotos e vídeos. Nada sai sem a sua aprovação.", centimos: 14900, modo: "subscrever", pagina: "/pt/solucoes/" },
  { id: "escritorio", nome: "Escritório no telemóvel", resumo: "Um assistente de IA no seu computador, com três rotinas, pedido pelo telemóvel.", centimos: 3900, modo: "subscrever", pagina: "/pt/escritorio/" },
  { id: "relatorio", nome: "Relatório do mês", resumo: "Receitas, ocupação, avaliações e o que mudou, numa página.", centimos: 1900, modo: "subscrever", pagina: "/pt/solucoes/" },
  { id: "mensagens", nome: "Mensagens ao cliente", resumo: "Antes, na véspera e depois: mensagens aprovadas por si uma vez, enviadas a tempo.", centimos: 1500, modo: "subscrever", pagina: "/pt/solucoes/" },
  { id: "visita-virtual", nome: "Visita virtual", resumo: "Visita 3D feita a partir de fotografias. Paga-se só depois de a ver pronta.", centimos: 9000, modo: "pedido", unidade: "por casa, pagamento único", pagina: "/pt/visita-virtual/" },
  { id: "askora", nome: "Askora", resumo: "Assistente de IA no WhatsApp que já usa.", centimos: 5900, modo: "reservar", pagina: "/pt/askora/" },
  { id: "brandward", nome: "Brandward", resumo: "Anúncios, mensagens e artigos com a sua marca, prontos a aprovar.", centimos: 4900, modo: "reservar", pagina: "/pt/brandward/" },
  { id: "piloto-anuncios", nome: "Piloto de anúncios (Brandward)", resumo: "Revisão diária dos anúncios no Facebook e no Instagram, com até três propostas por dia para aprovar com um toque. Escalões pelo gasto em anúncios: até 300 €/mês, 19 €; até 1.000 €, 39 €; acima, 79 €.", centimos: 1900, modo: "reservar", unidade: "a partir de", pagina: "/pt/brandward/#piloto" },
  { id: "dealward", nome: "Dealward", resumo: "Da reunião com o cliente à proposta.", centimos: 2900, modo: "reservar", pagina: "/pt/dealward/" },
  { id: "feedable", nome: "Feedable", resumo: "As suas publicações no Instagram e no Facebook à hora marcada.", centimos: 900, modo: "reservar", pagina: "/pt/feedable/" },
  { id: "tudo-junto", nome: "Pacote Tudo junto", resumo: "Site com assistente, Askora no WhatsApp, mensagens do Instagram e do Messenger; em alojamentos, Findable.", centimos: 8900, modo: "reservar", pagina: "/pt/solucoes/" },
  { id: "completo", nome: "Pacote Completo", resumo: "Tudo junto, mais redes, Brandward, mensagens ao cliente e relatório do mês.", centimos: 24900, modo: "reservar", pagina: "/pt/solucoes/" },
];
const DIAS_GRATIS = 14;

type Env = { DB: any } & Record<string, any>;
const P = () => ((globalThis as any).process?.env ?? {}) as Record<string, string | undefined>;
// Chaves: em "live" usam-se PAYPAL_LIVE_CLIENT_ID / PAYPAL_LIVE_CLIENT_SECRET / PAYPAL_LIVE_WEBHOOK_ID; em "sandbox", as sem LIVE.
export function lerChaves(env: Env) {
  const live = String(env.PAYPAL_ENV ?? P().PAYPAL_ENV) === "live", k = (n: string) => String(env[live ? n.replace("PAYPAL_", "PAYPAL_LIVE_") : n] ?? "");
  P().PAYPAL_ENV = live ? "live" : "sandbox";
  for (const n of ["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID"]) { const v = k(n); if (v) P()[n] = v; else delete P()[n]; }
}
export const ambiente = () => (P().PAYPAL_ENV === "live" ? "live" : "sandbox");
export const configurado = () => !!(P().PAYPAL_CLIENT_ID && P().PAYPAL_CLIENT_SECRET);
const base = () => (ambiente() === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");
const euros = (c: number) => ({ currency_code: "EUR", value: (c / 100).toFixed(2) });
export const cortar = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
export const rnd = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");


class ErroPP extends Error { constructor(m: string, public status: number, public issue: string | null) { super(m); } }
let tk: { v: string; exp: number; amb: string } | null = null;
async function token() {
  if (tk && tk.amb === ambiente() && tk.exp > Date.now() + 60_000) return tk.v;
  const r = await fetch(`${base()}/v1/oauth2/token`, { method: "POST", headers: { Authorization: "Basic " + btoa(`${P().PAYPAL_CLIENT_ID}:${P().PAYPAL_CLIENT_SECRET}`), "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials" });
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new ErroPP("PayPal: credenciais recusadas", r.status, "AUTH");
  tk = { v: j.access_token, exp: Date.now() + (j.expires_in ?? 3000) * 1000, amb: ambiente() };
  return tk.v;
}
export async function pp(path: string, o: { method?: string; body?: unknown; idem?: string } = {}): Promise<any> {
  const r = await fetch(base() + path, { method: o.method ?? "GET", headers: { Authorization: "Bearer " + (await token()), "Content-Type": "application/json", Prefer: "return=representation", ...(o.idem ? { "PayPal-Request-Id": o.idem } : {}) }, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
  if (r.status === 204) return {};
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) { console.error("[paypal]", path, r.status, j?.details?.[0]?.issue ?? j?.name, j?.debug_id); throw new ErroPP(j?.details?.[0]?.description ?? j?.message ?? "Erro no PayPal", r.status, j?.details?.[0]?.issue ?? j?.name ?? null); }
  return j;
}

async function plano(env: Env, prod: (typeof CATALOGO)[number]) {
  const amb = ambiente(), q = (k: string, c: number) => env.DB.prepare("SELECT externo FROM paypal_planos WHERE ambiente=? AND chave=? AND centimos=?").bind(amb, k, c).first();
  const guardar = (k: string, c: number, x: string) => env.DB.prepare("INSERT OR REPLACE INTO paypal_planos (ambiente, chave, centimos, externo) VALUES (?,?,?,?)").bind(amb, k, c, x).run();
  let produto = (await q("_produto", 0))?.externo;
  if (!produto) {
    const p = await pp("/v1/catalogs/products", { method: "POST", idem: `nexora-produto-${amb}`, body: { name: "Nexora", description: "Nexora: sites e assistentes de IA para pequenos negócios", type: "SERVICE", category: "SOFTWARE", home_url: "https://www.nexora-labs.tech/pt/" } });
    produto = p.id; await guardar("_produto", 0, p.id);
  }
  const tem = (await q(prod.id, prod.centimos))?.externo;
  if (tem) return tem as string;
  const pl = await pp("/v1/billing/plans", { method: "POST", idem: `nexora-${prod.id}-${prod.centimos}-${amb}`, body: {
    product_id: produto, name: `${prod.nome} (mensal)`.slice(0, 127), status: "ACTIVE",
    billing_cycles: [
      { frequency: { interval_unit: "DAY", interval_count: DIAS_GRATIS }, tenure_type: "TRIAL", sequence: 1, total_cycles: 1, pricing_scheme: { fixed_price: euros(0) } },
      { frequency: { interval_unit: "MONTH", interval_count: 1 }, tenure_type: "REGULAR", sequence: 2, total_cycles: 0, pricing_scheme: { fixed_price: euros(prod.centimos) } },
    ],
    payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 },
  } });
  await guardar(prod.id, prod.centimos, pl.id);
  return pl.id as string;
}

export async function eAdmin(headers: Headers) {
  let s; try { s = await auth.api.getSession({ headers }); } catch { const h = new Headers(headers); h.delete("authorization"); s = await auth.api.getSession({ headers: h }).catch(() => null); }
  return !!s && s.user.email.toLowerCase() === adminEmail && !!s.user.emailVerified;
}
const estadoPP: Record<string, string> = { APPROVAL_PENDING: "a aguardar aprovação", APPROVED: "aprovada", ACTIVE: "ativa", SUSPENDED: "suspensa", CANCELLED: "cancelada", EXPIRED: "terminada" };
async function sincronizar(env: Env, id: string, origem = "https://www.nexora-labs.tech") {
  const s = await pp(`/v1/billing/subscriptions/${encodeURIComponent(id)}`);
  await env.DB.prepare("UPDATE subscricoes SET estado=?, proxima=?, atualizado=? WHERE paypal_id=?").bind(estadoPP[s.status] ?? String(s.status).toLowerCase(), s.billing_info?.next_billing_time ?? null, Date.now(), id).run();
  if (s.status === "ACTIVE" && s.custom_id) await notificar(env, s.custom_id, "ativa", origem);
  return s;
}
// Envia o aviso interno e a confirmação ao cliente uma só vez por referência e momento ("novo" ou "ativa").
async function notificar(env: Env, ref: string, momento: "novo" | "ativa", origem: string) {
  try {
    const ok = await env.DB.prepare("INSERT OR IGNORE INTO subscricoes_avisos (ref, tipo, quando) VALUES (?,?,?)").bind(ref, momento, Date.now()).run();
    if (!ok?.meta?.changes) return;
    const l = await env.DB.prepare("SELECT * FROM subscricoes WHERE ref=?").bind(ref).first();
    if (!l) return;
    const nome = CATALOGO.find((p) => p.id === l.produto)?.nome ?? l.produto;
    await Promise.all([avisarNovo(env, l, nome, origem), confirmarCliente(env, l, nome, origem)]);
  } catch (e) { console.error("[notificar]", e); }
}
export const depois = (c: any, p: Promise<unknown>) => { try { c.executionCtx.waitUntil(p); } catch { /* sem contexto */ } };
export const abre = (url: URL) => ambiente() === "live" || url.searchParams.get("ensaio") === "1";

export function registerSubscricoes(app: Hono) {
  app.get("/api/subscricoes/catalogo", (c) => {
    lerChaves(c.env as Env);
    const u = new URL(c.req.url);
    return c.json({ diasGratis: DIAS_GRATIS, pagamentos: configurado() && abre(u) ? ambiente() : "fechado", iva: "Preços sem IVA (regime de isenção).", produtos: CATALOGO }, 200, { "cache-control": "no-store" });
  });

  app.post("/api/subscricoes/pedido", async (c) => {
    const env = c.env as Env; lerChaves(env);
    const u = new URL(c.req.url), o = c.req.header("origin");
    if (o && o !== u.origin) return c.json({ erro: "Pedido recusado" }, 403);
    const b: any = await c.req.json().catch(() => ({}));
    const prod = CATALOGO.find((p) => p.id === b.produto);
    const nome = cortar(b.nome, 120), email = cortar(b.email, 160).toLowerCase();
    if (!prod) return c.json({ erro: "Produto desconhecido." }, 400);
    if (!nome || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return c.json({ erro: "Indique o nome e um email válido." }, 400);
    if (b.site) return c.json({ ok: true, reserva: true }); // armadilha para robôs
    const id = rnd(8), ref = "NX-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + id.slice(0, 4).toUpperCase(), t = rnd(16), agora = Date.now();
    const pagar = prod.modo === "subscrever" && configurado() && abre(u);
    await env.DB.prepare("INSERT INTO subscricoes (id, ref, token, produto, modo, centimos, nome, email, telefone, negocio, nif, notas, ambiente, estado, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, ref, t, prod.id, pagar ? "subscrever" : prod.modo === "subscrever" ? "pedido" : prod.modo, prod.centimos, nome, email, cortar(b.telefone, 40) || null, cortar(b.negocio, 160) || null, cortar(b.nif, 20) || null, cortar(b.notas, 800) || null, pagar ? ambiente() : null, pagar ? "a aguardar aprovação" : prod.modo === "reservar" ? "lugar reservado" : "pedido recebido", agora, agora).run();
    if (!pagar) { depois(c, notificar(env, ref, "novo", u.origin)); return c.json({ ok: true, reserva: true, ref }); }
    try {
      const planId = await plano(env, prod);
      const volta = `${u.origin}/api/subscricoes/retorno?ref=${ref}&t=${t}`;
      const s = await pp("/v1/billing/subscriptions", { method: "POST", idem: `nexora-sub-${id}`, body: {
        plan_id: planId, custom_id: ref, subscriber: { email_address: email, name: { given_name: nome.split(" ")[0].slice(0, 60), surname: nome.split(" ").slice(1).join(" ").slice(0, 60) || undefined } },
        application_context: { brand_name: "Nexora", locale: "pt-PT", shipping_preference: "NO_SHIPPING", user_action: "SUBSCRIBE_NOW", return_url: volta, cancel_url: `${u.origin}/pt/precos/?cancelado=${ref}` },
      } });
      const link = s.links?.find((l: any) => l.rel === "approve")?.href;
      await env.DB.prepare("UPDATE subscricoes SET paypal_id=?, atualizado=? WHERE id=?").bind(s.id, Date.now(), id).run();
      if (!link) throw new ErroPP("Sem ligação de aprovação", 502, null);
      return c.json({ ok: true, aprovar: link, ref });
    } catch (e: any) {
      await env.DB.prepare("UPDATE subscricoes SET estado=?, atualizado=? WHERE id=?").bind("erro no PayPal", Date.now(), id).run();
      return c.json({ erro: e?.issue === "AUTH" ? "O pagamento por PayPal não está disponível neste momento. Registámos o seu pedido e entramos em contacto." : "Não foi possível falar com o PayPal. Registámos o seu pedido e entramos em contacto.", ref }, 502);
    }
  });

  app.get("/api/subscricoes/retorno", async (c) => {
    const env = c.env as Env; lerChaves(env);
    const u = new URL(c.req.url), ref = u.searchParams.get("ref") ?? "", t = u.searchParams.get("t") ?? "";
    const row = await env.DB.prepare("SELECT paypal_id, token FROM subscricoes WHERE ref=?").bind(ref).first();
    if (!row || row.token !== t) return c.redirect("/pt/precos/", 302);
    if (row.paypal_id) await sincronizar(env, row.paypal_id, u.origin).catch(() => null);
    return c.redirect(`/pt/precos/obrigado/?ref=${encodeURIComponent(ref)}&t=${encodeURIComponent(t)}`, 302);
  });

  // Documento de subscrição: não é fatura. Serve de confirmação para o cliente e para a contabilidade.
  app.get("/api/subscricoes/documento", async (c) => {
    const env = c.env as Env;
    const u = new URL(c.req.url), ref = u.searchParams.get("ref") ?? "", t = u.searchParams.get("t") ?? "";
    const r = await env.DB.prepare("SELECT * FROM subscricoes WHERE ref=?").bind(ref).first();
    if (!r || (r.token !== t && !(await eAdmin(c.req.raw.headers)))) return c.json({ erro: "Documento não encontrado" }, 404);
    const p = CATALOGO.find((x) => x.id === r.produto);
    return c.json({ ref: r.ref, data: new Date(r.criado).toISOString().slice(0, 10), produto: p?.nome ?? r.produto, unidade: p?.unidade ?? null, modo: r.modo, centimos: r.centimos, diasGratis: r.modo === "subscrever" ? DIAS_GRATIS : 0, estado: r.estado, proxima: r.proxima, cliente: { nome: r.nome, email: r.email, negocio: r.negocio, nif: r.nif }, ensaio: r.ambiente === "sandbox" }, 200, { "cache-control": "no-store" });
  });

  app.post("/api/paypal/webhook", async (c) => {
    const env = c.env as Env; lerChaves(env);
    const ev: any = await c.req.json().catch(() => null);
    if (!ev || !configurado() || !P().PAYPAL_WEBHOOK_ID) return c.json({ ok: false }, 400);
    const h = (k: string) => c.req.header(k) ?? "";
    const v = await pp("/v1/notifications/verify-webhook-signature", { method: "POST", body: { auth_algo: h("paypal-auth-algo"), cert_url: h("paypal-cert-url"), transmission_id: h("paypal-transmission-id"), transmission_sig: h("paypal-transmission-sig"), transmission_time: h("paypal-transmission-time"), webhook_id: P().PAYPAL_WEBHOOK_ID, webhook_event: ev } }).catch(() => ({}));
    if (v.verification_status !== "SUCCESS") return c.json({ ok: false }, 401);
    const id = String(ev.event_type ?? "").startsWith("BILLING.SUBSCRIPTION") ? ev.resource?.id : ev.resource?.billing_agreement_id;
    if (id) await sincronizar(env, id).catch((e) => console.error("[webhook]", e));
    return c.json({ ok: true });
  });

  app.get("/api/subscricoes/lista", async (c) => {
    if (!(await eAdmin(c.req.raw.headers))) return c.json({ erro: "Sem acesso" }, 403);
    const { results } = await (c.env as Env).DB.prepare("SELECT ref, produto, modo, centimos, nome, email, telefone, negocio, estado, ambiente, proxima, criado FROM subscricoes ORDER BY criado DESC LIMIT 500").all();
    return c.json({ subscricoes: results }, 200, { "cache-control": "no-store" });
  });

  // Backoffice: cancelar uma subscrição a pedido do cliente (o estado chega depois pelo aviso do PayPal).
  app.post("/api/subscricoes/cancelar", async (c) => {
    if (!(await eAdmin(c.req.raw.headers))) return c.json({ erro: "Sem acesso" }, 403);
    const env = c.env as Env; lerChaves(env);
    const b: any = await c.req.json().catch(() => ({}));
    const r = await env.DB.prepare("SELECT paypal_id FROM subscricoes WHERE ref=?").bind(String(b.ref ?? "")).first();
    if (!r?.paypal_id) return c.json({ erro: "Subscrição não encontrada" }, 404);
    await pp(`/v1/billing/subscriptions/${encodeURIComponent(r.paypal_id)}/cancel`, { method: "POST", body: { reason: String(b.motivo ?? "Pedido do cliente").slice(0, 120) } }).catch((e) => { if (!(e instanceof ErroPP && e.status === 422)) throw e; });
    const s = await sincronizar(env, r.paypal_id);
    return c.json({ ok: true, estado: s.status });
  });

  // Uma vez por ambiente, no backoffice: regista o aviso de retorno no PayPal e devolve o id para PAYPAL_WEBHOOK_ID.
  app.post("/api/subscricoes/ligar-webhook", async (c) => {
    if (!(await eAdmin(c.req.raw.headers))) return c.json({ erro: "Sem acesso" }, 403);
    lerChaves(c.env as Env);
    if (!configurado()) return c.json({ erro: "Faltam as chaves do PayPal na Cloudflare." }, 400);
    const url = new URL(c.req.url).origin + "/api/paypal/webhook";
    const l = await pp("/v1/notifications/webhooks");
    const hit = l.webhooks?.find((w: any) => w.url === url);
    const id = hit?.id ?? (await pp("/v1/notifications/webhooks", { method: "POST", body: { url, event_types: ["BILLING.SUBSCRIPTION.ACTIVATED", "BILLING.SUBSCRIPTION.UPDATED", "BILLING.SUBSCRIPTION.CANCELLED", "BILLING.SUBSCRIPTION.SUSPENDED", "BILLING.SUBSCRIPTION.EXPIRED", "BILLING.SUBSCRIPTION.PAYMENT.FAILED", "PAYMENT.SALE.COMPLETED"].map((name) => ({ name })) } })).id;
    return c.json({ ambiente: ambiente(), webhook_id: id });
  });
}
