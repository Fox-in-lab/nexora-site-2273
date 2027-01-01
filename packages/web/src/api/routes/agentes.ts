// Porta para agentes de IA (ChatGPT, Claude, Gemini e outros): a Fox Village, do mesmo dono da Nexora, é o primeiro caso.
// Servidor MCP sem estado (JSON-RPC por HTTP, "Streamable HTTP") em /mcp/fox-village e a mesma informação em REST + OpenAPI.
// Lê a disponibilidade e os preços reais do site oficial fox-in.com. Não cria reservas: devolve a ligação de reserva direta,
// onde o hóspede confirma, e o WhatsApp. A equipa confirma cada pedido.
import type { Hono } from "hono";

const SITE = "https://fox-in.com";
const RESERVA = `${SITE}/fox-village/encontre-a-sua-casa`;
const WHATSAPP = "https://wa.me/351910121249";
const VERSAO = "2027-01-01";

const FACTOS = {
  nome: "Fox Village",
  o_que_e: "Quatro casas de pedra para férias, na aldeia da Urgueira (Macieira de Alcôba, Águeda), na Serra do Caramulo, Portugal. A aldeia tem outras casas que não são da Fox Village.",
  altitude_m: 700,
  lotacao_total: 21,
  estadia_minima_noites: 2,
  piscina: "Piscina partilhada só entre as quatro casas, de maio a outubro. Fica privada do grupo em reservas de três ou quatro casas, que incluem sempre a Casa da Guia.",
  vistas: "Em dias limpos vê-se o Atlântico; à noite, as luzes de Aveiro e o farol da Barra.",
  perto: "Aveiro e a Mealhada a menos de uma hora de carro.",
  site_oficial: `${SITE}/fox-village`,
  reserva_direta: RESERVA,
  whatsapp: WHATSAPP,
  nota: "Preços e disponibilidade vêm do site oficial no momento do pedido. A reserva confirma-se no site ou com a equipa.",
};

const DESC: Record<string, string> = {
  "casa-s-domingos": "Casa de pedra pequena (cerca de 37 m²), para casais. Aquecimento elétrico e ar condicionado no piso inferior.",
  "casa-do-altar": "Casa de pedra (cerca de 60 m²): cama de casal e sofá-cama para duas pessoas no open space. Salamandra.",
  "casa-das-beiras": "Casa de pedra (cerca de 80 m²) com lareira e pátio.",
  "casa-da-guia": "A casa mais recente da Fox Village (cerca de 120 m²): cama de casal e três individuais, salamandra a lenha e churrasqueira fixa privada. Ao lado da piscina.",
};

type Prop = { slug: string; brand: string; namePt: string; kind: string; maxGuests: number; baseGuests: number; basePriceCents: number; extraGuestCents: number; minNights: number; active: boolean; comingSoon: boolean; components: string[] };

async function rpc(path: string, json: unknown) {
  const r = await fetch(`${SITE}/api/rpc/${path}`, { method: "POST", headers: { "content-type": "application/json", "user-agent": "NexoraAgentes/1.0" }, body: JSON.stringify({ json }) });
  if (!r.ok) throw new Error(`site ${r.status}`);
  return ((await r.json()) as any).json;
}
const eur = (c: number) => Math.round(c) / 100;
const dataOk = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const ligacao = (e?: string, s?: string, p?: number) => {
  const u = new URL(RESERVA);
  if (e) u.searchParams.set("checkIn", e);
  if (s) u.searchParams.set("checkOut", s);
  if (p) u.searchParams.set("adults", String(p));
  u.searchParams.set("utm_source", "assistente-ia");
  return u.toString();
};

async function casas() {
  const l = (await rpc("availability/properties", {})) as Prop[];
  return l.filter((p) => p.brand === "fox-village" && p.active && !p.comingSoon).map((p) => ({
    id: p.slug, nome: p.namePt, tipo: p.components.length > 1 ? `conjunto de ${p.components.length} casas` : "casa",
    casas_incluidas: p.components, pessoas_max: p.maxGuests, pessoas_incluidas: p.baseGuests,
    preco_base_noite_eur: eur(p.basePriceCents), pessoa_extra_noite_eur: eur(p.extraGuestCents), noites_min: p.minNights,
    descricao: DESC[p.slug] || (p.components.length > 1 ? `Junta ${p.components.length} casas da Fox Village para grupos.` : undefined),
  }));
}

async function disponibilidade(a: { entrada?: string; saida?: string; pessoas?: number }) {
  const { entrada, saida } = a; const pessoas = Math.max(1, Math.min(21, Math.round(Number(a.pessoas) || 2)));
  if (!dataOk(entrada) || !dataOk(saida)) return { erro: "Use datas no formato AAAA-MM-DD em entrada e saida." };
  if (Date.parse(saida!) <= Date.parse(entrada!)) return { erro: "A saída tem de ser depois da entrada." };
  const j = await rpc("availability/search", { checkIn: entrada, checkOut: saida, adults: pessoas });
  const opcoes = (j.results as any[]).filter((r) => r.brand === "fox-village" && r.available && r.quote).map((r) => ({
    id: r.slug, nome: r.namePt, pessoas_max: r.maxGuests, noites: r.quote.nights.length,
    total_eur: eur(r.quote.subtotalCents),
    total_pagando_ja_eur: r.quote.full?.totalCents ? eur(r.quote.full.totalCents) : undefined,
    reservar: ligacao(entrada, saida, pessoas),
  })).sort((x, y) => x.total_eur - y.total_eur);
  const motivos = (j.results as any[]).filter((r) => r.brand === "fox-village" && !r.available).map((r) => ({ id: r.slug, nome: r.namePt, motivo: r.reason === "guests" ? "não cabe o grupo" : "indisponível nestas datas" }));
  return {
    entrada, saida, pessoas, noites: j.nights, dia_entrada: j.checkInWeekday,
    disponiveis: opcoes, indisponiveis: motivos,
    nota: opcoes.length ? "Preços do site oficial agora; a reserva confirma-se no site ou com a equipa. «total_pagando_ja» é o valor com pagamento total antecipado." : "Sem casas livres para este grupo nestas datas. Sugira outras datas ou fale com a equipa no WhatsApp.",
    reserva_direta: ligacao(entrada, saida, pessoas), whatsapp: WHATSAPP,
  };
}

function pedido(a: { entrada?: string; saida?: string; pessoas?: number; casa?: string }) {
  return {
    como_reservar: "A reserva faz-se no site oficial, sem intermediários: abra a ligação, confirme a casa e os dados e pague lá. Dúvidas ou grupos: WhatsApp, onde responde a Alexa, assistente de IA da Fox Village, e a equipa confirma.",
    reservar: ligacao(a.entrada, a.saida, a.pessoas), whatsapp: WHATSAPP,
  };
}

const RO = { readOnlyHint: true, destructiveHint: false, openWorldHint: true, idempotentHint: true };
const TOOLS = [
  { name: "fox_village_informacao", description: "Informação geral da Fox Village (casas de pedra para férias na Serra do Caramulo, Portugal): o que é, lotação, piscina, regras básicas e ligações oficiais.", inputSchema: { type: "object", properties: {} }, annotations: RO },
  { name: "fox_village_casas", description: "Lista as casas e os conjuntos para grupos da Fox Village, com lotação, preço base por noite e estadia mínima, lidos do site oficial.", inputSchema: { type: "object", properties: {} }, annotations: RO },
  { name: "fox_village_disponibilidade", description: "Diz que casas da Fox Village estão livres entre duas datas para um número de pessoas, com o preço total real do site oficial e a ligação de reserva direta.", inputSchema: { type: "object", properties: { entrada: { type: "string", description: "Data de entrada, AAAA-MM-DD" }, saida: { type: "string", description: "Data de saída, AAAA-MM-DD" }, pessoas: { type: "integer", minimum: 1, maximum: 21, description: "Número de pessoas" } }, required: ["entrada", "saida", "pessoas"] }, annotations: RO },
  { name: "fox_village_reservar", description: "Dá a ligação de reserva direta no site oficial (já com datas e pessoas) e o WhatsApp da Fox Village. Não cria a reserva: o hóspede confirma no site.", inputSchema: { type: "object", properties: { entrada: { type: "string" }, saida: { type: "string" }, pessoas: { type: "integer" }, casa: { type: "string" } } }, annotations: RO },
];

async function chamar(nome: string, a: any) {
  if (nome === "fox_village_informacao") return FACTOS;
  if (nome === "fox_village_casas") return { casas: await casas(), reserva_direta: RESERVA };
  if (nome === "fox_village_disponibilidade") return disponibilidade(a || {});
  if (nome === "fox_village_reservar") return pedido(a || {});
  throw new Error("ferramenta desconhecida");
}


// In Love with Portugal: uma só app com todos os alojamentos parceiros (reserva direta, sem comissões). Hoje: Fox Village.
const PARCEIROS = [{ id: "fox-village", nome: "Fox Village", regiao: "Centro", zona: "Serra do Caramulo, Águeda (Aveiro)", tipo: "casas de pedra para férias, turismo rural", resumo: FACTOS.o_que_e, site: FACTOS.site_oficial }];
const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const zonaOk = (p: (typeof PARCEIROS)[0], q?: string) => !q || norm(`${p.regiao} ${p.zona} ${p.tipo} ${p.nome}`).includes(norm(q)) || /portugal|centro|aveiro|viseu|caramulo|agueda|serra|montanha|rural/.test(norm(q));
const ILWP_TOOLS = [
  { name: "ilwp_alojamentos", description: "Lista os alojamentos portugueses parceiros da In Love with Portugal, todos com reserva direta no site do dono, sem comissões. Filtro opcional por região ou zona.", inputSchema: { type: "object", properties: { zona: { type: "string", description: "Região, distrito, serra ou cidade (opcional)" } } }, annotations: RO },
  { name: "ilwp_procurar", description: "Procura alojamentos parceiros livres em Portugal entre duas datas para um número de pessoas, com preço total real e ligação de reserva direta.", inputSchema: { type: "object", properties: { entrada: { type: "string", description: "AAAA-MM-DD" }, saida: { type: "string", description: "AAAA-MM-DD" }, pessoas: { type: "integer", minimum: 1 }, zona: { type: "string", description: "Região ou zona (opcional)" } }, required: ["entrada", "saida", "pessoas"] }, annotations: RO },
  { name: "ilwp_detalhes", description: "Detalhes de um alojamento parceiro: casas, lotação, preços base e regras.", inputSchema: { type: "object", properties: { alojamento: { type: "string", description: "id devolvido por ilwp_alojamentos, p. ex. fox-village" } }, required: ["alojamento"] }, annotations: RO },
];
async function chamarIlwp(nome: string, a: any = {}) {
  if (nome === "ilwp_alojamentos") return { alojamentos: PARCEIROS.filter((p) => zonaOk(p, a.zona)), nota: "Rede a crescer: por agora, o primeiro parceiro. Reserva sempre direta no site de cada alojamento." };
  if (nome === "ilwp_procurar") {
    const lista = PARCEIROS.filter((p) => zonaOk(p, a.zona));
    const res = [] as any[];
    for (const p of lista) if (p.id === "fox-village") { const d: any = await disponibilidade(a); if (d.erro) return d; res.push({ alojamento: p.nome, zona: p.zona, ...d }); }
    return { resultados: res, nota: res.length ? "Preços reais de cada site; reserva direta, sem comissões." : "Sem parceiros nessa zona por agora." };
  }
  if (nome === "ilwp_detalhes") { if (a.alojamento !== "fox-village") return { erro: "Alojamento desconhecido. Use ilwp_alojamentos." }; return { ...FACTOS, casas: await casas() }; }
  throw new Error("ferramenta desconhecida");
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, mcp-session-id, mcp-protocol-version, authorization", "access-control-expose-headers": "mcp-session-id" };

function openapi() {
  return {
    openapi: "3.1.0",
    info: { title: "Fox Village — disponibilidade e reserva direta", version: VERSAO, description: "Casas de pedra para férias na Serra do Caramulo, Portugal. Dados reais do site oficial fox-in.com. Feito pela Nexora." },
    servers: [{ url: "https://www.nexora-labs.tech" }],
    paths: {
      "/api/agentes/fox-village/casas": { get: { operationId: "listarCasas", summary: "Casas e conjuntos, lotação e preço base", responses: { "200": { description: "Lista de casas" } } } },
      "/api/agentes/fox-village/disponibilidade": { get: { operationId: "verDisponibilidade", summary: "Casas livres e preço total entre duas datas", parameters: [
        { name: "entrada", in: "query", required: true, schema: { type: "string", format: "date" } },
        { name: "saida", in: "query", required: true, schema: { type: "string", format: "date" } },
        { name: "pessoas", in: "query", required: true, schema: { type: "integer", minimum: 1, maximum: 21 } }], responses: { "200": { description: "Opções livres com preço e ligação de reserva" } } } },
    },
  };
}

const servir = (cfg: { nome: string; titulo: string; instr: string; tools: any[]; call: (n: string, a: any) => Promise<any> }) => async (c: any) => {
    let msg: any;
    try { msg = await c.req.json(); } catch { return c.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON inválido" } }, 400, CORS); }
    const um = async (m: any) => {
      if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") return { jsonrpc: "2.0", id: m?.id ?? null, error: { code: -32600, message: "pedido inválido" } };
      if (m.id === undefined) return null; // notificação
      const ok = (result: unknown) => ({ jsonrpc: "2.0", id: m.id, result });
      switch (m.method) {
        case "initialize":
          return ok({ protocolVersion: m.params?.protocolVersion || "2025-06-18", capabilities: { tools: { listChanged: false } }, serverInfo: { name: cfg.nome, title: cfg.titulo, version: VERSAO }, instructions: cfg.instr });
        case "ping": return ok({});
        case "tools/list": return ok({ tools: cfg.tools });
        case "tools/call": {
          try {
            const r = await cfg.call(m.params?.name, m.params?.arguments);
            return ok({ content: [{ type: "text", text: JSON.stringify(r, null, 1) }], structuredContent: r, isError: !!(r as any)?.erro });
          } catch (e: any) { return ok({ content: [{ type: "text", text: `Não foi possível: ${e?.message || e}` }], isError: true }); }
        }
        default: return { jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "método desconhecido" } };
      }
    };
    if (Array.isArray(msg)) { const out = (await Promise.all(msg.map(um))).filter(Boolean); return out.length ? c.json(out, 200, CORS) : new Response(null, { status: 202, headers: CORS }); }
    const r = await um(msg);
    return r ? c.json(r, 200, CORS) : new Response(null, { status: 202, headers: CORS });
  };

export function registerAgentes(app: Hono) {
  app.options("/mcp/*", (c) => new Response(null, { status: 204, headers: CORS }));
  app.options("/api/agentes/*", (c) => new Response(null, { status: 204, headers: CORS }));
  app.get("/mcp/fox-village", (c) => c.json({ servidor: "Fox Village MCP", transporte: "streamable-http (POST JSON-RPC)", ferramentas: TOOLS.map((t) => t.name), feito_por: "Nexora" }, 200, CORS));

  app.post("/mcp/fox-village", servir({ nome: "fox-village", titulo: "Fox Village (Serra do Caramulo)", tools: TOOLS, call: chamar,
    instr: "Use estas ferramentas para responder sobre a Fox Village, quatro casas de pedra para férias na Serra do Caramulo, Portugal, com preços e disponibilidade reais. A reserva é direta no site oficial: dê sempre a ligação «reservar». Não invente comodidades." }));
  app.post("/mcp/in-love-with-portugal", servir({ nome: "in-love-with-portugal", titulo: "In Love with Portugal", tools: ILWP_TOOLS, call: chamarIlwp,
    instr: "In Love with Portugal junta alojamentos portugueses com reserva direta no site do dono, sem comissões. Use ilwp_procurar para datas e pessoas; dê sempre a ligação de reserva direta; não invente comodidades nem preços." }));
  app.get("/mcp/in-love-with-portugal", (c) => c.json({ servidor: "In Love with Portugal MCP", transporte: "streamable-http (POST JSON-RPC)", ferramentas: ILWP_TOOLS.map((t) => t.name) }, 200, CORS));
  app.get("/api/agentes/fox-village/casas", async (c) => { try { return c.json({ ...FACTOS, casas: await casas() }, 200, CORS); } catch (e: any) { return c.json({ erro: String(e?.message || e) }, 502, CORS); } });
  app.get("/api/agentes/fox-village/disponibilidade", async (c) => {
    try { const q = c.req.query(); return c.json(await disponibilidade({ entrada: q.entrada, saida: q.saida, pessoas: Number(q.pessoas) }), 200, CORS); }
    catch (e: any) { return c.json({ erro: String(e?.message || e) }, 502, CORS); }
  });
  app.get("/api/agentes/fox-village/openapi.json", (c) => c.json(openapi(), 200, CORS));
}
