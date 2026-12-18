import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { backoffice } from './routes/backoffice';
import { proposals } from './routes/proposals';
import { auth } from './auth';
import { registerPhotos } from './routes/photos';

// API features are oRPC procedures, one file per feature in ./routes/,
// composed into this router — typed end-to-end via the clients
// (web: src/web/lib/api.ts, mobile: lib/api.ts).
// Keep each routes/ file under 500 lines (`bun run lint` enforces this);
// split into more feature files as they grow.
// Patterns and examples: skills/app/references/api.md
export const router = {
  ping,
  backoffice,
  proposals,
};

export type AppRouter = typeof router;
/** Typed client for the router — used by the web and mobile api clients. */
export type AppRouterClient = RouterClient<AppRouter>;

const app = createApp(router);
app.on(['GET','POST'], '/api/auth/*', (c)=>auth.handler(c.req.raw));
registerPhotos(app as any);
// diagnóstico temporário: só devolve mensagens de erro, sem dados
app.get('/api/diag-7f3', async (c) => {
  const { db } = await import('./database');
  const sch = await import('./database/schema');
  const out: Record<string, string> = {};
  for (const [k, f] of Object.entries({
    quotes: () => db.select().from(sch.quotes).limit(1),
    settings: () => db.select().from(sch.pricingSettings).limit(1),
    ledger: () => db.select().from(sch.ledger).limit(1),
    shares: () => db.select().from(sch.proposalShares).limit(1),
  })) { try { const r = await f(); out[k] = 'ok ' + r.length; } catch (e) { out[k] = String((e as any)?.message ?? e) + ' | ' + String((e as any)?.cause?.message ?? ''); } }
  return c.json(out);
});
// Rare plain-HTTP endpoints (webhooks, streaming, the Better Auth handler)
// register here with full paths, e.g. app.post("/api/webhooks/example", ...)

export default app;
