"""Valida negocios.json antes de gravar. Uso: python3 validar.py [ficheiro]"""
import json, re, sys
R = "serra-do-caramulo aveiro viana-do-castelo braga vila-real braganca porto viseu guarda coimbra leiria castelo-branco santarem lisboa portalegre setubal evora beja faro acores madeira ria-de-aveiro serra-da-estrela peneda-geres vale-do-douro costa-vicentina grande-lago-do-alqueva sintra arrabida aldeias-historicas aldeias-do-xisto".split()
C = "pontos-de-interesse trilhos-natureza gastronomia alojamento servicos-locais".split()
K = {"region", "category", "slug", "name", "address", "phone", "website", "tags", "added", "source", "desc"}
L = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "negocios.json", encoding="utf-8"))
e, slugs, nomes = [], set(), set()
for n in L:
    s = n.get("slug", "?")
    def x(m): e.append(f"{s}: {m}")
    if set(n) != K: x(f"campos {set(n) ^ K}")
    if n["region"] not in R: x("região inválida")
    if n["category"] not in C: x("categoria inválida")
    if not re.fullmatch(r"[a-z0-9-]{3,60}", s) or s in slugs: x("slug inválido ou repetido")
    k = (n["name"].casefold(), n["region"])
    if k in nomes: x("nome repetido na região")
    slugs.add(s); nomes.add(k)
    if n["website"] and not re.match(r"https?://", n["website"]): x("website inválido")
    if n["phone"] and not re.fullmatch(r"\+351 \d{3} \d{3} \d{3}", n["phone"]): x("telefone: usar +351 000 000 000")
    if not n["website"] and not n["phone"]: x("sem contacto público")
    if not n["source"].startswith("http"): x("sem fonte")
    if set(n["desc"]) != {"pt", "en", "es", "fr"} or not all(40 <= len(v) <= 260 for v in n["desc"].values()): x("descrição: 4 línguas, 40 a 260 caracteres")
    if len(n["tags"]) > 3: x("no máximo 3 etiquetas")
print("\n".join(e) or f"OK: {len(L)} fichas"); sys.exit(bool(e))
