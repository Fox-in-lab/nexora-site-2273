#!/usr/bin/env python3
"""SEO do site da Nexora (páginas estáticas em packages/web/public).

Corre sempre que uma página pública muda:  python3 tools/seo.py
- Dados estruturados (bloco marcado data-nx-seo, refeito a cada corrida): WebPage, BreadcrumbList,
  SoftwareApplication nas páginas de produto, FAQPage a partir das <details>, VideoObject.
- Etiquetas Twitter em falta.
- sitemap.xml com lastmod (data do último commit de cada ficheiro) e vídeos.
Páginas com noindex ficam de fora do sitemap.
"""
import html, json, re, subprocess, pathlib, datetime

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PUB = RAIZ / "packages/web/public"
SITE = "https://www.nexora-labs.tech"
ORG = {"@type": "Organization", "@id": SITE + "/#organizacao", "name": "Nexora", "url": SITE + "/",
       "logo": SITE + "/favicon.svg"}

# página → (nome curto na migalha, categoria do produto ou None, estado)
PRODUTOS = {
    "/pt/askora/": ("Askora", "BusinessApplication", "em ensaio"),
    "/pt/brandward/": ("Brandward", "BusinessApplication", "em ensaio"),
    "/pt/dealward/": ("Dealward", "BusinessApplication", "em ensaio"),
    "/pt/escritorio/": ("Escritório no telemóvel", "BusinessApplication", "piloto"),
    "/pt/feedable/": ("Feedable", "BusinessApplication", "em uso interno"),
    "/pt/findable/": ("Findable", "BusinessApplication", "piloto"),
    "/pt/homeward/": ("Homeward", "FinanceApplication", "em ensaio"),
    "/pt/steward/": ("Steward", "FinanceApplication", "em ensaio"),
    "/pt/visita-virtual/": ("Visita virtual", "MultimediaApplication", "em ensaio"),
}
NOMES = {"/pt/solucoes/": "Soluções", "/pt/precos/": "Preços", "/pt/alojamento-local/": "Alojamento local",
         "/pt/kit-alojamento-local/": "Kit do Anfitrião", "/pt/guias/registo-alojamento-local/": "Guia: registo de alojamento local",
         "/pt/guias/gestao-alojamento-local/": "Guia: gestão de alojamento local",
         "/pt/informacao-legal": "Informação legal", "/pt/privacidade": "Privacidade"}
VIDEOS = {
    "/pt/": dict(name="A Nora apresenta a Nexora", file="/nora/nora-apresenta-som.mp4", thumb="/nora/nora-apresenta.webp",
                 description="A Nora, personagem de inteligência artificial da Nexora, apresenta-se e mostra o que a Nexora faz. Vídeo e voz criados com inteligência artificial.",
                 date="2027-01-02"),
    "/pt/solucoes/": dict(name="Tudo o que a Nexora faz, num só vídeo", file="/nora/nora-produtos.mp4", thumb="/nora/nora-produtos.webp",
                 description="A Nora, assistente de inteligência artificial da Nexora, passa por cada ferramenta: site e assistente, Askora, Brandward, Feedable, Findable, visita virtual, Dealward, Steward, Homeward e LEVEL UP. Vídeo e voz criados com inteligência artificial.",
                 date="2027-01-02", dur=62),
}


def caminho_url(f: pathlib.Path) -> str:
    r = "/" + str(f.relative_to(PUB)).replace("\\", "/")
    if r.endswith("/index.html"):
        return r[: -len("index.html")]
    return r[: -len(".html")] if r.endswith(".html") else r


def texto(x: str) -> str:
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", x))).strip()


def meta(s, nome):
    m = re.search(r'<meta (?:name|property)="%s" content="([^"]*)"' % re.escape(nome), s)
    return html.unescape(m.group(1)) if m else None


def ultimo_commit(f: pathlib.Path) -> str:
    r = subprocess.run(["git", "log", "-1", "--format=%cs", "--", str(f)], cwd=RAIZ, capture_output=True, text=True)
    return r.stdout.strip() or datetime.date.today().isoformat()


def blocos(url, s):
    titulo = re.sub(r"\s*\|\s*Nexora\s*$", "", texto(re.search(r"<title>(.*?)</title>", s, re.S).group(1)))
    desc = meta(s, "description") or ""
    img = meta(s, "og:image")
    g = [{"@type": "WebPage", "@id": SITE + url + "#pagina", "url": SITE + url, "name": titulo, "description": desc,
          "inLanguage": "pt-PT", "isPartOf": {"@type": "WebSite", "@id": SITE + "/#site", "url": SITE + "/", "name": "Nexora"},
          "publisher": {"@id": ORG["@id"]}, **({"primaryImageOfPage": img} if img else {})}]
    if url != "/pt/":
        itens = [{"@type": "ListItem", "position": 1, "name": "Nexora", "item": SITE + "/pt/"}]
        partes = url.strip("/").split("/")[1:]
        for i, p in enumerate(partes):
            alvo = "/pt/" + "/".join(partes[: i + 1]) + ("/" if (i < len(partes) - 1 or url.endswith("/")) else "")
            nome = (PRODUTOS.get(alvo, (None,))[0] or NOMES.get(alvo)
                    or ("Privacidade" if p == "privacidade" else "Obrigado" if p == "obrigado" else "Guias" if p == "guias" else p.replace("-", " ").capitalize()))
            existe = (PUB / alvo.strip("/") / "index.html").exists() or (PUB / (alvo.strip("/") + ".html")).exists()
            if existe:
                itens.append({"@type": "ListItem", "position": len(itens) + 1, "name": nome, "item": SITE + alvo})
        g.append({"@type": "BreadcrumbList", "itemListElement": itens})
    if url in PRODUTOS:
        nome, cat, estado = PRODUTOS[url]
        g.append({"@type": "SoftwareApplication", "name": nome, "applicationCategory": cat, "operatingSystem": "Web",
                  "description": desc, "url": SITE + url, "inLanguage": "pt-PT", "publisher": {"@id": ORG["@id"]},
                  "creativeWorkStatus": estado, **({"image": img} if img else {})})
    ld_existente = " ".join(re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S))
    faq = re.findall(r"<details[^>]*>\s*<summary[^>]*>(.*?)</summary>(.*?)</details>", s, re.S)
    if faq and "FAQPage" not in ld_existente:
        g.append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": texto(q),
                  "acceptedAnswer": {"@type": "Answer", "text": texto(a)}} for q, a in faq]})
    if url in VIDEOS:
        v = VIDEOS[url]
        vo = {"@type": "VideoObject", "name": v["name"], "description": v["description"], "thumbnailUrl": SITE + v["thumb"],
              "contentUrl": SITE + v["file"], "uploadDate": v["date"] + "T12:00:00+00:00", "inLanguage": "pt-PT",
              "publisher": {"@id": ORG["@id"]}}
        if v.get("dur"):
            vo["duration"] = "PT%dS" % v["dur"]
        g.append(vo)
    if "Organization" not in ld_existente:
        g.append(ORG)
    return {"@context": "https://schema.org", "@graph": g}


def main():
    urls = []
    for f in sorted(PUB.glob("**/*.html")):
        if f.name.startswith("google") or "/d/" in str(f):
            continue
        s = f.read_text(encoding="utf-8")
        url = caminho_url(f)
        noindex = re.search(r'<meta name="robots" content="[^"]*noindex', s) is not None
        if not url.startswith("/pt/") and not url.startswith("/ilwp/"):
            continue
        novo = re.sub(r'\n?<script type="application/ld\+json" data-nx-seo>.*?</script>', "", s, flags=re.S)
        if not noindex and url.startswith("/pt/") and "<title>" in novo:
            bloco = '<script type="application/ld+json" data-nx-seo>' + json.dumps(blocos(url, novo), ensure_ascii=False) + "</script>"
            novo = novo.replace("</head>", bloco + "\n</head>", 1)
            if "twitter:card" not in novo:
                t = meta(novo, "og:title"); d = meta(novo, "og:description"); i = meta(novo, "og:image")
                tw = '<meta name="twitter:card" content="summary_large_image">'
                if t: tw += '<meta name="twitter:title" content="%s">' % html.escape(t, quote=True)
                if d: tw += '<meta name="twitter:description" content="%s">' % html.escape(d, quote=True)
                if i: tw += '<meta name="twitter:image" content="%s">' % html.escape(i, quote=True)
                novo = novo.replace("</head>", tw + "\n</head>", 1)
        if novo != s:
            f.write_text(novo, encoding="utf-8")
        if not noindex and url.startswith("/pt/"):
            urls.append((url, f))
    linhas = ['<?xml version="1.0" encoding="UTF-8"?>',
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
              '<url><loc>%s/</loc><xhtml:link rel="alternate" hreflang="en" href="%s/"/><xhtml:link rel="alternate" hreflang="pt-PT" href="%s/pt/"/><xhtml:link rel="alternate" hreflang="x-default" href="%s/"/></url>' % (SITE, SITE, SITE, SITE)]
    prio = lambda u: "1.0" if u == "/pt/" else "0.9" if u in ("/pt/solucoes/", "/pt/precos/", "/pt/alojamento-local/") else "0.8" if u in PRODUTOS else "0.3" if "privacidade" in u or "legal" in u else "0.7"
    for url, f in urls:
        x = '<url><loc>%s%s</loc><lastmod>%s</lastmod><priority>%s</priority>' % (SITE, url, ultimo_commit(f), prio(url))
        if url == "/pt/":
            x += '<xhtml:link rel="alternate" hreflang="pt-PT" href="%s/pt/"/><xhtml:link rel="alternate" hreflang="en" href="%s/"/>' % (SITE, SITE)
        if url in VIDEOS:
            v = VIDEOS[url]
            x += ("<video:video><video:thumbnail_loc>%s%s</video:thumbnail_loc><video:title>%s</video:title><video:description>%s</video:description>"
                  "<video:content_loc>%s%s</video:content_loc>%s<video:publication_date>%sT12:00:00+00:00</video:publication_date></video:video>") % (
                SITE, v["thumb"], html.escape(v["name"]), html.escape(v["description"]), SITE, v["file"],
                "<video:duration>%d</video:duration>" % v["dur"] if v.get("dur") else "", v["date"])
        linhas.append(x + "</url>")
    linhas.append("</urlset>")
    (PUB / "sitemap.xml").write_text("\n".join(linhas) + "\n", encoding="utf-8")
    print(len(urls) + 1, "endereços no sitemap")


if __name__ == "__main__":
    main()
