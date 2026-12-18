import { cp } from "node:fs/promises";
import { resolve } from "node:path";
import type { Connect, Plugin, ResolvedConfig } from "vite";
import { servePortugueseSite } from "../src/portuguese-site";

function mount(middlewares: Connect.Server, staticRoot: string) {
  middlewares.use(async (req, res, next) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      const response = await servePortugueseSite(url, req.method ?? "GET", staticRoot);
      if (!response) return next();
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      next(error);
    }
  });
}

export default function portugueseSitePlugin(): Plugin {
  let config: ResolvedConfig;
  return {
    name: "nexora-portuguese-site",
    configResolved(resolved) {
      config = resolved;
    },
    configureServer(server) {
      mount(server.middlewares, server.config.publicDir);
    },
    configurePreviewServer(server) {
      mount(server.middlewares, resolve(server.config.root, server.config.build.outDir));
    },
    closeBundle: {
      order: "post",
      sequential: true,
      async handler() {
        if (config.command !== "build") return;
        // Keep the supplied static packages byte-for-byte after asset optimization.
        for (const dir of ["pt/apresentacao", "pt/visita-virtual", "pt/escritorio"]) {
          await cp(
            resolve(config.publicDir, dir),
            resolve(config.root, config.build.outDir, dir),
            { recursive: true },
          );
        }
      },
    },
  };
}