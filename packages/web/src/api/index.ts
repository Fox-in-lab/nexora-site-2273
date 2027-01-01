import type { RouterClient } from "@orpc/server";
import { createApp } from "./__core/app";
import { ping } from "./routes/ping";
import { backoffice } from './routes/backoffice';
import { proposals } from './routes/proposals';
import { auth } from './auth';
import { registerPhotos } from './routes/photos';
import { registerAnalytics } from './routes/analytics';
import { registerAgentes } from './routes/agentes';
import { registerSubscricoes } from './routes/subscricoes';
import { registerCompras } from './routes/compras';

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
registerAnalytics(app as any);
registerAgentes(app as any);
registerSubscricoes(app as any);
registerCompras(app as any);
// Rare plain-HTTP endpoints (webhooks, streaming, the Better Auth handler)
// register here with full paths, e.g. app.post("/api/webhooks/example", ...)

export default app;
