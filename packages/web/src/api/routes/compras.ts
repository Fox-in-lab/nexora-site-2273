// Compras de produtos digitais da Nexora (pagamento único PayPal, Orders v2) e entrega por ligação de download.
// O ficheiro fica numa pasta com nome aleatório (public/d/...) e só é entregue pela API depois de a compra estar paga.
// Regra do Pedro: enquanto PAYPAL_ENV não for "live", a compra só abre com ?ensaio=1.
import type { Hono } from "hono";
import { lerChaves, ambiente, configurado, cortar, rnd, pp, eAdmin, depois, abre } from "./subscricoes";
import { enviar, caixa, esc, eur } from "./subscricoes-email";

export const DIGITAIS: { id: string; nome: string; centimos: number; ficheiro: string; nomeFicheiro: string; pagina: string }[] = [
  { id: "kit-anfitriao", nome: "Kit do Anfitrião", centimos: 2400, ficheiro: "/d/04f23e33bf2bb9b077e23a9b823e4a33/kit-do-anfitriao-nexora.zip", nomeFicheiro: "Kit do Anfitriao - Nexora.zip", pagina: "/pt/kit-alojamento-local/" },
];
const MAX_DOWNLOADS = 20;
type Env = { DB: any; ASSETS?: { fetch: (r: Request) => Promise<Response> } } & Record<string, any>;

async function avisos(env: Env, l: any, origem: string) {
  try {
    const ok = await env.DB.prepare("UPDATE compras SET avisado=1 WHERE ref=? AND avisado=0").bind(l.ref).run();
    if (!ok?.meta?.changes) return;
    const p = DIGITAIS.find((x) => x.id === l.produto); if (!p) return;
    const dl = `${origem}/api/compras/download?ref=${encodeURIComponent(l.ref)}&t=${encodeURIComponent(l.token)}`;
    const doc = `${origem}/pt/kit-alojamento-local/obrigado/?ref=${encodeURIComponent(l.ref)}&t=${encodeURIComponent(l.token)}`;
    const primeiro = esc(String(l.nome).split(" ")[0]);
    const par = [`Olá, ${primeiro}.`, `Sou a Nora, a assistente de inteligência artificial da Nexora. Obrigado pela compra do <b>${esc(p.nome)}</b> (referência ${esc(l.ref)}, ${eur(l.centimos)}).`,
      `<a href="${dl}" style="display:inline-block;background:#060709;color:#f3f2ee;text-decoration:none;padding:12px 20px;border-radius:40px">Descarregar o kit</a>`,
      `A ligação é sua e fica válida para ${MAX_DOWNLOADS} descargas. Comece pelo ficheiro «00 Comece aqui». Os documentos Word e a folha de cálculo são editáveis.`,
      `O comprovativo da compra está aqui: <a href="${doc}">comprovativo</a>. Não serve de fatura.`,
      `Se tiver alguma dúvida, responda a este email.<br><br>Nora<br><span style="color:#777">Assistente de IA da Nexora · sou uma inteligência artificial; uma pessoa da equipa acompanha o seu pedido</span>`];
    const html = caixa("O seu kit está pronto.", par.map((x) => `<p style="margin:0 0 14px">${x}</p>`).join(""));
    const text = par.map((x) => x.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "")).join("\n\n") + `\n\nDescarregar: ${dl}`;
    await Promise.all([
      enviar(env, { to: l.email, subject: `O seu ${p.nome} está pronto a descarregar`, text, html }),
      enviar(env, { to: "mail@nexora-labs.tech", subject: `[Nexora] Venda: ${p.nome} · ${l.nome}${l.ambiente === "sandbox" ? " (ENSAIO)" : ""}`, text: `Venda ${l.ref}: ${p.nome}, ${eur(l.centimos)}\n${l.nome} <${l.email}>${l.nif ? "\nNIF: " + l.nif : ""}`, html: caixa(`Venda: ${esc(p.nome)}`, `<p>${esc(l.ref)} · ${eur(l.centimos)}<br>${esc(l.nome)} · ${esc(l.email)}${l.nif ? "<br>NIF: " + esc(l.nif) : ""}${l.ambiente === "sandbox" ? "<br><b>ENSAIO</b>" : ""}</p>`), replyTo: l.email }),
    ]);
  } catch (e) { console.error("[compras avisos]", e); }
}

async function capturar(env: Env, l: any, origem: string) {
  if (l.estado === "paga" || !l.paypal_id) return l;
  let o: any;
  try { o = await pp(`/v2/checkout/orders/${encodeURIComponent(l.paypal_id)}/capture`, { method: "POST", idem: `nexora-cap-${l.id}`, body: {} }); }
  catch (e: any) { if (e?.issue === "ORDER_ALREADY_CAPTURED") o = await pp(`/v2/checkout/orders/${encodeURIComponent(l.paypal_id)}`); else throw e; }
  const cap = o?.purchase_units?.[0]?.payments?.captures?.[0];
  const estado = o?.status === "COMPLETED" && cap?.status === "COMPLETED" ? "paga" : cap?.status === "PENDING" ? "pagamento pendente" : String(o?.status ?? "erro").toLowerCase();
  await env.DB.prepare("UPDATE compras SET estado=?, atualizado=? WHERE id=?").bind(estado, Date.now(), l.id).run();
  l.estado = estado;
  if (estado === "paga") await avisos(env, l, origem);
  return l;
}
const linha = (env: Env, ref: string, t: string) => env.DB.prepare("SELECT * FROM compras WHERE ref=? AND token=?").bind(ref, t).first();

export function registerCompras(app: Hono) {
  app.get("/api/compras/catalogo", (c) => {
    lerChaves(c.env as Env);
    return c.json({ pagamentos: configurado() && abre(new URL(c.req.url)) ? ambiente() : "fechado", produtos: DIGITAIS.map(({ id, nome, centimos, pagina }) => ({ id, nome, centimos, pagina })) }, 200, { "cache-control": "no-store" });
  });

  app.post("/api/compras/pedido", async (c) => {
    const env = c.env as Env; lerChaves(env);
    const u = new URL(c.req.url), o = c.req.header("origin");
    if (o && o !== u.origin) return c.json({ erro: "Pedido recusado" }, 403);
    const b: any = await c.req.json().catch(() => ({}));
    const p = DIGITAIS.find((x) => x.id === b.produto);
    const nome = cortar(b.nome, 120), email = cortar(b.email, 160).toLowerCase();
    if (!p) return c.json({ erro: "Produto desconhecido." }, 400);
    if (!nome || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return c.json({ erro: "Indique o nome e um email válido." }, 400);
    if (b.site) return c.json({ ok: true });
    if (!configurado() || !abre(u)) return c.json({ erro: "As compras ainda não estão abertas. Escreva para mail@nexora-labs.tech." }, 409);
    const id = rnd(8), ref = "NXK-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + id.slice(0, 4).toUpperCase(), t = rnd(16), agora = Date.now();
    await env.DB.prepare("INSERT INTO compras (id, ref, token, produto, centimos, nome, email, nif, ambiente, estado, criado, atualizado) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, ref, t, p.id, p.centimos, nome, email, cortar(b.nif, 20) || null, ambiente(), "a aguardar pagamento", agora, agora).run();
    try {
      const ord = await pp("/v2/checkout/orders", { method: "POST", idem: `nexora-ord-${id}`, body: {
        intent: "CAPTURE",
        purchase_units: [{ reference_id: p.id, custom_id: ref, description: `${p.nome} (produto digital)`.slice(0, 127), amount: { currency_code: "EUR", value: (p.centimos / 100).toFixed(2) } }],
        payment_source: { paypal: { experience_context: { brand_name: "Nexora", locale: "pt-PT", shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW", return_url: `${u.origin}/api/compras/retorno?ref=${ref}&t=${t}`, cancel_url: `${u.origin}${p.pagina}?cancelado=1` } } },
      } });
      const link = ord.links?.find((l: any) => l.rel === "payer-action" || l.rel === "approve")?.href;
      await env.DB.prepare("UPDATE compras SET paypal_id=? WHERE id=?").bind(ord.id, id).run();
      if (!link) throw new Error("sem ligação de pagamento");
      return c.json({ ok: true, ref, aprovar: link });
    } catch (e: any) {
      console.error("[compras pedido]", e?.message);
      await env.DB.prepare("UPDATE compras SET estado='erro', atualizado=? WHERE id=?").bind(Date.now(), id).run();
      return c.json({ erro: "Não foi possível abrir o PayPal. Tente de novo dentro de momentos." }, 502);
    }
  });

  app.get("/api/compras/retorno", async (c) => {
    const env = c.env as Env; lerChaves(env);
    const u = new URL(c.req.url), ref = u.searchParams.get("ref") ?? "", t = u.searchParams.get("t") ?? "";
    const l = await linha(env, ref, t); if (!l) return c.redirect("/pt/kit-alojamento-local/?erro=1");
    const p = DIGITAIS.find((x) => x.id === l.produto);
    try { await capturar(env, l, u.origin); } catch (e: any) { console.error("[compras retorno]", e?.message); }
    return c.redirect(`${p?.pagina ?? "/pt/"}obrigado/?ref=${encodeURIComponent(ref)}&t=${encodeURIComponent(t)}`);
  });

  app.get("/api/compras/documento", async (c) => {
    const env = c.env as Env; const u = new URL(c.req.url);
    const l = await linha(env, u.searchParams.get("ref") ?? "", u.searchParams.get("t") ?? "");
    if (!l) return c.json({ erro: "Não encontrado" }, 404);
    const p = DIGITAIS.find((x) => x.id === l.produto);
    return c.json({ ref: l.ref, produto: p?.nome ?? l.produto, centimos: l.centimos, nome: l.nome, email: l.email, nif: l.nif, estado: l.estado, data: l.criado, ensaio: l.ambiente === "sandbox", download: l.estado === "paga" ? `/api/compras/download?ref=${encodeURIComponent(l.ref)}&t=${encodeURIComponent(l.token)}` : null, restantes: Math.max(0, MAX_DOWNLOADS - l.downloads) }, 200, { "cache-control": "no-store" });
  });

  app.get("/api/compras/download", async (c) => {
    const env = c.env as Env; const u = new URL(c.req.url);
    const l = await linha(env, u.searchParams.get("ref") ?? "", u.searchParams.get("t") ?? "");
    const p = l && DIGITAIS.find((x) => x.id === l.produto);
    if (!l || !p) return c.text("Ligação inválida.", 404);
    if (l.estado !== "paga") return c.text("O pagamento ainda não está confirmado.", 402);
    if (l.downloads >= MAX_DOWNLOADS) return c.text("Esta ligação chegou ao limite de descargas. Escreva para mail@nexora-labs.tech.", 429);
    if (!env.ASSETS) return c.text("Indisponível.", 503);
    const r = await env.ASSETS.fetch(new Request(u.origin + p.ficheiro));
    if (!r.ok) return c.text("Ficheiro indisponível.", 503);
    await env.DB.prepare("UPDATE compras SET downloads=downloads+1, atualizado=? WHERE id=?").bind(Date.now(), l.id).run();
    return new Response(r.body, { headers: { "content-type": "application/zip", "content-disposition": `attachment; filename="${p.nomeFicheiro}"`, "cache-control": "no-store", "x-robots-tag": "noindex" } });
  });

  app.get("/api/compras/lista", async (c) => {
    if (!(await eAdmin(c.req.raw.headers))) return c.json({ erro: "Sem acesso" }, 403);
    const r = await (c.env as Env).DB.prepare("SELECT ref, produto, centimos, nome, email, nif, ambiente, estado, downloads, criado FROM compras ORDER BY criado DESC LIMIT 200").all();
    return c.json(r.results ?? []);
  });
}
