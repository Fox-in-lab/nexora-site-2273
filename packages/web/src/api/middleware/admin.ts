import { ORPCError } from '@orpc/server';
import { base } from '../__core/app';
import { auth, adminEmail } from '../auth';

export const admin = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers:context.headers });
  if (!session) throw new ORPCError('UNAUTHORIZED', {message:'Inicia sessão para continuar.'});
  if (session.user.email.toLowerCase() !== adminEmail || !session.user.emailVerified) throw new ORPCError('FORBIDDEN', {message:'Esta conta não tem acesso ao backoffice.'});
  return next({ context:{ user:session.user } });
});