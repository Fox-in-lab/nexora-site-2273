import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const pages = new Map([
  ["/pt/", "index.html"],
  ["/pt/index.html", "index.html"],
  ["/pt/alojamento-local/", "alojamento-local/index.html"],
  ["/pt/informacao-legal", "informacao-legal.html"],
  ["/pt/privacidade", "privacidade.html"],
  ["/pt/apresentacao/", "apresentacao/index.html"],
  ["/pt/visita-virtual/", "visita-virtual/index.html"],
  ["/pt/escritorio/", "escritorio/index.html"],
  ["/pt/escritorio/nora.jpg", "escritorio/nora.jpg"],
  ["/pt/solucoes/", "solucoes/index.html"],
  ["/pt/feedable/", "feedable/index.html"],
  ["/pt/homeward/", "homeward/index.html"],
  ["/pt/steward/", "steward/index.html"],
  ["/pt/homeward/app/", "homeward/app/index.html"],
  ["/pt/steward/app/", "steward/app/index.html"],
  ["/pt/contas-local.js", "contas-local.js"],
  ["/pt/askora/", "askora/index.html"],
  ["/pt/askora/privacidade/", "askora/privacidade/index.html"],
  ["/pt/askora/nora.jpg", "askora/nora.jpg"],
]);

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export async function servePortugueseSite(url: URL, method: string, staticRoot: string) {
  const { pathname, search } = url;
  if (pathname !== "/pt" && !pathname.startsWith("/pt/")) return;
  if (method !== "GET" && method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  if (pathname === "/pt") {
    return new Response(null, { status: 308, headers: { Location: `/pt/${search}` } });
  }
  if (pathname === "/pt/apresentacao") {
    return new Response(null, { status: 308, headers: { Location: `/pt/apresentacao/${search}` } });
  }
  if (pathname === "/pt/visita-virtual") {
    return new Response(null, { status: 308, headers: { Location: `/pt/visita-virtual/${search}` } });
  }
  if (pathname === "/pt/escritorio") {
    return new Response(null, { status: 308, headers: { Location: `/pt/escritorio/${search}` } });
  }
  if (["/pt/feedable", "/pt/askora", "/pt/askora/privacidade", "/pt/homeward", "/pt/steward"].includes(pathname)) {
    return new Response(null, { status: 308, headers: { Location: `${pathname}/${search}` } });
  }
  if (pathname === "/pt/solucoes") {
    return new Response(null, { status: 308, headers: { Location: `/pt/solucoes/${search}` } });
  }
  if (pathname === "/pt/alojamento-local") {
    return new Response(null, { status: 308, headers: { Location: `/pt/alojamento-local/${search}` } });
  }

  const asset = /^\/pt\/((?:assets|fonts|images)\/[\w.-]+\.(?:css|js|woff2|webp|svg|png)|runable\.js|nexora-icon\.svg|og-image\.png)$/.exec(pathname);
  const slideAsset = /^\/pt\/(apresentacao\/(?:casa\.jpg|dm-sans\.woff2|logo\.svg|lora-italic\.woff2|nora\.jpg|rececao\.jpg))$/.exec(pathname);
  const tourAsset = /^\/pt\/(visita-virtual\/(?:index\.html|tour\.js|three\.min\.js|casa\.js|fonts\.css|partilha\.jpg|img\/\d{2}\.jpg))$/.exec(pathname);
  const file = pages.get(pathname) ?? asset?.[1] ?? slideAsset?.[1] ?? tourAsset?.[1];
  if (file) {
    try {
      const contents = await readFile(join(staticRoot, "pt", file));
      return new Response(method === "HEAD" ? null : contents, {
        headers: { "Content-Type": contentTypes[extname(file)], "Content-Length": String(contents.length) },
      });
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
  }
  return new Response(method === "HEAD" ? null : "Não encontrado", { status: 404 });
}