// One-time creation of the backoffice account on a fresh database (Cloudflare).
// Works only while no user exists and only with the SETUP_TOKEN secret.
import { auth, adminEmail } from "./api/auth";
import { db } from "./api/database";
import { user } from "./api/database/schema";

const page = (body: string) => new Response(`<!doctype html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Nexora · conta do backoffice</title><style>body{background:#060709;color:#F3F2EE;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0}form,div{max-width:360px;width:90%}input,button{width:100%;padding:12px;margin:8px 0;border-radius:10px;border:1px solid #25272A;background:#0d0f12;color:#F3F2EE;font-size:16px}button{background:#BDF069;color:#060709;font-weight:600;border:0}p{color:#A2A4AA}</style></head><body>${body}</body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });

export async function setupAdmin(request: Request, env: Record<string, unknown>) {
  const url = new URL(request.url);
  const token = String(env.SETUP_TOKEN ?? "");
  const given = url.searchParams.get("t") ?? "";
  const existing = await db.select({ id: user.id }).from(user).limit(1);
  if (!token || given !== token || existing.length) return page(`<div><h1>Indisponível</h1><p>Esta página já não está ativa.</p></div>`);
  if (request.method === "GET") {
    return page(`<form method="post"><h1>Conta do backoffice</h1><p>${adminEmail}</p><input type="email" name="email" value="${adminEmail}" autocomplete="username" readonly><input type="password" name="password" minlength="12" required autocomplete="new-password" placeholder="Nova palavra-passe (mín. 12)"><button>Criar conta</button></form>`);
  }
  const form = await request.formData();
  const password = String(form.get("password") ?? "");
  if (password.length < 12) return page(`<div><h1>Palavra-passe curta</h1><p>Usa pelo menos 12 caracteres. Volta atrás e tenta de novo.</p></div>`);
  const ctx = await auth.$context;
  const created = await ctx.internalAdapter.createUser({ email: adminEmail, name: "Nexora", emailVerified: true });
  await ctx.internalAdapter.linkAccount({ userId: created.id, providerId: "credential", accountId: created.id, password: await ctx.password.hash(password) });
  return page(`<div><h1>Conta criada ✓</h1><p>Já podes entrar no backoffice em <a style="color:#53DCE9" href="/backoffice">/backoffice</a>.</p></div>`);
}
