// Emails das subscrições: aviso interno para mail@nexora-labs.tech e confirmação ao cliente, assinada pela Nora (identificada como IA).
// Envio pela API da Resend (segredo RESEND_NEXORA_KEY na Cloudflare; RESEND_FROM opcional, p. ex. "Nora · Nexora <nora@nexora-labs.tech>").
// Sem chave não se envia nada: o pedido fica no backoffice como sempre.
type Env = Record<string, any>;
export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const eur = (c: number) => (c / 100).toLocaleString("pt-PT", { minimumFractionDigits: 2 }) + " €";
const data = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" }) : "");

export type Linha = { ref: string; token: string; produto: string; modo: string; centimos: number; nome: string; email: string; telefone?: string | null; negocio?: string | null; notas?: string | null; estado: string; proxima?: string | null; ambiente?: string | null };

export async function enviar(env: Env, o: { to: string; subject: string; text: string; html: string; replyTo?: string }) {
  const key = env.RESEND_NEXORA_KEY || env.RESEND_API_KEY;
  if (!key) { console.log("[email] sem chave Resend:", o.subject); return false; }
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.RESEND_FROM || "Nora · Nexora <nora@nexora-labs.tech>", to: [o.to], subject: o.subject, text: o.text, html: o.html, reply_to: o.replyTo || "mail@nexora-labs.tech" }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) { console.error("[email]", r.status, (await r.text()).slice(0, 200)); return false; }
  return true;
}

export const caixa = (titulo: string, corpo: string) => `<!doctype html><html lang="pt-PT"><body style="margin:0;background:#f3f2ee;font-family:Helvetica,Arial,sans-serif;color:#15161a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px"><div style="background:#060709;border-radius:18px;padding:26px 28px;color:#f3f2ee">
<div style="font-size:13px;letter-spacing:.22em;color:#a2a4aa">NEXORA</div><h1 style="font-weight:300;font-size:26px;line-height:1.25;margin:16px 0 0">${titulo}</h1></div>
<div style="background:#fff;border-radius:18px;padding:26px 28px;margin-top:12px;font-size:15px;line-height:1.65">${corpo}</div>
<p style="font-size:12px;color:#777;line-height:1.5;margin:16px 6px">Nexora · P. Dias Ferreira, ENI · mail@nexora-labs.tech · www.nexora-labs.tech<br>Preços sem IVA (regime de isenção). Esta mensagem não é uma fatura.</p></div></body></html>`;

export async function avisarNovo(env: Env, l: Linha, nomeProduto: string, origem: string) {
  const tipo = l.modo === "subscrever" ? (l.estado === "ativa" ? "Nova subscrição ativa" : "Subscrição a aguardar o PayPal") : l.modo === "reservar" ? "Nova reserva de lugar" : "Novo pedido";
  const doc = `${origem}/pt/precos/obrigado/?ref=${encodeURIComponent(l.ref)}&t=${encodeURIComponent(l.token)}`;
  const linhas: [string, string][] = [["Referência", l.ref], ["Produto", nomeProduto], ["Valor", eur(l.centimos) + (l.modo === "pedido" && l.produto === "visita-virtual" ? " (único)" : " por mês")], ["Estado", l.estado + (l.proxima ? ` · 1.ª cobrança ${data(l.proxima)}` : "")], ["Nome", l.nome], ["Email", l.email], ["Telefone", l.telefone || "—"], ["Negócio", l.negocio || "—"], ["Notas", l.notas || "—"]];
  const html = caixa(`${esc(tipo)}: ${esc(nomeProduto)}`, `<table style="width:100%;border-collapse:collapse">${linhas.map(([a, b]) => `<tr><td style="padding:7px 0;color:#777;width:34%;vertical-align:top">${a}</td><td style="padding:7px 0">${esc(b)}</td></tr>`).join("")}</table><p style="margin-top:16px"><a href="${doc}">Ver o documento de subscrição</a>${l.ambiente === "sandbox" ? " · <b>ENSAIO</b>" : ""}</p>`);
  const text = `${tipo}: ${nomeProduto}\n\n` + linhas.map(([a, b]) => `${a}: ${b}`).join("\n") + `\n\nDocumento: ${doc}`;
  return enviar(env, { to: "mail@nexora-labs.tech", subject: `[Nexora] ${tipo}: ${nomeProduto} · ${l.nome}`, text, html, replyTo: l.email });
}

export async function confirmarCliente(env: Env, l: Linha, nomeProduto: string, origem: string) {
  const doc = `${origem}/pt/precos/obrigado/?ref=${encodeURIComponent(l.ref)}&t=${encodeURIComponent(l.token)}`;
  const primeiro = l.nome.split(" ")[0];
  let assunto: string, titulo: string, p: string[];
  if (l.modo === "subscrever") {
    assunto = `A sua subscrição do ${nomeProduto} está ativa`;
    titulo = `Boas-vindas à Nexora. <br>Vamos começar o ${esc(nomeProduto)}.`;
    p = [`Olá, ${esc(primeiro)}.`, `Sou a Nora, a assistente de inteligência artificial da Nexora. A sua subscrição do <b>${esc(nomeProduto)}</b> ficou ativa no PayPal, com a referência <b>${esc(l.ref)}</b>.`,
      `Os primeiros 14 dias são grátis: é o tempo para montarmos tudo consigo e o ver a funcionar. A primeira mensalidade, de ${eur(l.centimos)}, só é cobrada ${l.proxima ? "a " + data(l.proxima) : "no fim desse período"}. Se cancelar antes, não paga nada.`,
      `Para começar, responda a este email com o endereço do seu site, página ou anúncio, e o melhor horário para falarmos. Se preferir, inclua um número de telefone.`,
      `Pode ver e guardar o documento de subscrição aqui: <a href="${doc}">documento de subscrição</a>. Não serve de fatura.`,
      `Pode cancelar quando quiser, na sua conta PayPal ou respondendo a este email.`];
  } else if (l.modo === "reservar") {
    assunto = `O seu lugar no ${nomeProduto} está reservado`;
    titulo = `O seu lugar está reservado.`;
    p = [`Olá, ${esc(primeiro)}.`, `Sou a Nora, a assistente de inteligência artificial da Nexora. Reservámos o seu lugar no <b>${esc(nomeProduto)}</b> (referência ${esc(l.ref)}). Não pagou nada e não tem nenhum compromisso.`,
      `O ${esc(nomeProduto)} está em ensaio. Quando abrir, escrevemos-lhe primeiro, com o preço confirmado e os 14 dias grátis para experimentar.`,
      `Se quiser contar-nos já como é o seu negócio, responda a este email. Ajuda-nos a preparar tudo para si.`];
  } else {
    assunto = `Recebemos o seu pedido: ${nomeProduto}`;
    titulo = `Recebemos o seu pedido.`;
    p = [`Olá, ${esc(primeiro)}.`, `Sou a Nora, a assistente de inteligência artificial da Nexora. Recebemos o seu pedido de <b>${esc(nomeProduto)}</b> (referência ${esc(l.ref)}). Não há nada a pagar agora.`,
      `Vamos responder-lhe em breve para combinar os próximos passos. Se quiser adiantar, responda a este email com as fotografias ou a ligação do seu anúncio.`];
  }
  p.push(`Até já,<br>Nora<br><span style="color:#777">Assistente de IA da Nexora · sou uma inteligência artificial; uma pessoa da equipa acompanha o seu pedido</span>`);
  const html = caixa(titulo, p.map((x) => `<p style="margin:0 0 14px">${x}</p>`).join(""));
  const text = p.map((x) => x.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "")).join("\n\n") + (l.modo === "subscrever" ? `\n\nDocumento: ${doc}` : "");
  return enviar(env, { to: l.email, subject: assunto, text, html });
}
