import { ORPCError } from '@orpc/server';
import { base } from '../__core/app';
import { auth, adminEmail } from '../auth';

/* sessão do backoffice: se um token antigo no telemóvel fizer falhar a leitura, tenta só com o cookie */
async function session(headers: Headers) {
  try { return await auth.api.getSession({ headers }); }
  catch (e) {
    const h = new Headers(headers); h.delete('authorization');
    try { return await auth.api.getSession({ headers: h }); } catch { throw e; }
  }
}

export const admin = base.use(async ({ context, next }) => {
  const s = await session(context.headers).catch((e) => { throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Sessão: ' + String(e?.message ?? e) }); });
  if (!s) throw new ORPCError('UNAUTHORIZED', {message:'Inicia sessão para continuar.'});
  if (s.user.email.toLowerCase() !== adminEmail || !s.user.emailVerified) throw new ORPCError('FORBIDDEN', {message:'Esta conta não tem acesso ao backoffice.'});
  try { return await next({ context:{ user:s.user } }); }
  catch (e) {
    if (e instanceof ORPCError) throw e;
    throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Erro: ' + String((e as any)?.message ?? e).slice(0, 300) });
  }
});
