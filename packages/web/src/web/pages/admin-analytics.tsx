import { useEffect, useState } from "react";
import { AdminShell, AdminState } from "../components/admin-shell";
import { sessionHeaders } from "../lib/auth";

/* Análise de visitas: quem chega, de onde vem e por onde anda nas páginas da Nexora. */

type KV = { k: string; v: number };
type Data = {
  days: number;
  totals: { views: number; visitors: number; sessions: number; pagesPerSession: number; bounce: number; clicks: number };
  series: { day: string; views: number; visitors: number }[];
  pages: (KV & { title: string; secs: number | null })[];
  sources: KV[]; campaigns: KV[]; countries: KV[]; devices: KV[]; entries: KV[]; exits: KV[]; steps: KV[]; clicks: KV[];
  recent: { start: number; mins: number; src: string; country: string; device: string; pages: string[]; clicks: string[] }[];
};

const NAMES: Record<string, string> = {
  "/": "Início (EN)", "/pt/": "Início (PT)", "/pt": "Início (PT)", "/pt/solucoes/": "Soluções", "/pt/alojamento-local/": "Alojamento local",
  "/pt/escritorio/": "Escritório no telemóvel", "/pt/visita-virtual/": "Visita virtual", "/pt/apresentacao/": "Apresentação",
  "/pt/guias/registo-alojamento-local/": "Guia: registo de AL", "/pt/guias/gestao-alojamento-local/": "Guia: gestão de AL",
  "/pt/privacidade.html": "Privacidade", "/pt/informacao-legal.html": "Informação legal",
};
const name = (p: string) => NAMES[p] ?? p;
const PAISES: Record<string, string> = { PT: "Portugal", BR: "Brasil", ES: "Espanha", FR: "França", GB: "Reino Unido", US: "Estados Unidos", DE: "Alemanha", CH: "Suíça", LU: "Luxemburgo", NL: "Países Baixos", AO: "Angola", MZ: "Moçambique", "?": "Desconhecido" };
const dur = (s: number | null) => (s == null ? "—" : s < 60 ? `${s} s` : `${Math.round(s / 60)} min`);

export default function AdminAnalytics() {
  return (
    <AdminShell>
      <Analytics />
    </AdminShell>
  );
}

function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    setData(null); setErr("");
    fetch(`/api/analytics/summary?days=${days}`, { credentials: "include", headers: sessionHeaders() as Record<string, string> })
      .then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.error ?? "Não foi possível ler os dados."); return r.json(); })
      .then(setData).catch((e) => setErr(e.message));
  }, [days]);
  if (err) return <AdminState error={err} />;
  if (!data) return <AdminState />;
  const t = data.totals;
  const max = Math.max(1, ...data.series.map((d) => d.views));
  return (
    <div className="bo-content">
      <div className="bo-page-heading">
        <div>
          <span className="eyebrow">ANÁLISE DE VISITAS</span>
          <h1>Quem nos visita, e por onde anda.</h1>
          <p>Contagem própria, sem cookies. As tuas visitas ao backoffice e deste aparelho não contam.</p>
        </div>
        <div className="bo-an-period">
          {[7, 30, 90].map((d) => (
            <button key={d} className={d === days ? "bo-primary" : "bo-secondary"} onClick={() => setDays(d)}>{d} dias</button>
          ))}
        </div>
      </div>

      <div className="bo-metrics">
        <article><span>Visitantes</span><strong>{t.visitors}</strong><small>Diferentes, por dia</small></article>
        <article><span>Visitas</span><strong>{t.sessions}</strong><small>{t.pagesPerSession} páginas por visita</small></article>
        <article><span>Páginas vistas</span><strong>{t.views}</strong><small>{t.bounce}% saem na primeira página</small></article>
        <article><span>Cliques de contacto</span><strong>{t.clicks}</strong><small>WhatsApp, email e telefone</small></article>
      </div>

      {t.views === 0 && (
        <div className="bo-callout"><strong>Ainda sem visitas registadas.</strong><p>A contagem começou a 20/12/2026. Os números aparecem aqui assim que alguém abrir o site.</p></div>
      )}

      <div className="bo-panel">
        <div className="bo-section-title"><h2>Por dia</h2><span>páginas vistas · visitantes</span></div>
        <div className="bo-an-chart">
          {data.series.map((d) => (
            <div key={d.day} title={`${d.day}: ${d.views} páginas, ${d.visitors} visitantes`}>
              <i style={{ height: `${(d.views / max) * 100}%` }} />
              <b style={{ height: `${(d.visitors / max) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="bo-an-axis"><span>{data.series[0]?.day.slice(5)}</span><span>hoje</span></div>
      </div>

      <div className="bo-an-grid">
        <List title="De onde vêm" rows={data.sources} />
        <List title="Países" rows={data.countries.map((x) => ({ ...x, k: PAISES[x.k] ?? x.k }))} />
        <List title="Aparelhos" rows={data.devices} />
        <List title="Cliques de contacto" rows={data.clicks} empty="Ainda ninguém clicou no WhatsApp ou no email." />
        {data.campaigns.length > 0 && <List title="Campanhas (utm)" rows={data.campaigns} />}
      </div>

      <div className="bo-section-title" style={{ marginTop: 10 }}><h2>Páginas</h2><span>tempo típico na página</span></div>
      <div className="bo-table-wrap" style={{ marginBottom: 30 }}>
        <table className="bo-table">
          <thead><tr><th>Página</th><th>Vistas</th><th>Tempo</th><th>Entradas</th><th>Saídas</th></tr></thead>
          <tbody>
            {data.pages.map((p) => (
              <tr key={p.k}>
                <td><strong>{name(p.k)}</strong><span>{p.k}</span></td>
                <td>{p.v}</td>
                <td>{dur(p.secs)}</td>
                <td>{data.entries.find((e) => e.k === p.k)?.v ?? 0}</td>
                <td>{data.exits.find((e) => e.k === p.k)?.v ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bo-an-grid">
        <List title="Caminhos mais seguidos" rows={data.steps.map((s) => ({ ...s, k: s.k.split(" → ").map(name).join(" → ") }))} empty="Ainda ninguém passou de uma página para outra." />
      </div>

      <div className="bo-section-title" style={{ marginTop: 10 }}><h2>Últimas visitas</h2><span>o percurso de cada uma</span></div>
      <div className="bo-table-wrap">
        <table className="bo-table">
          <thead><tr><th>Quando</th><th>Origem</th><th>Percurso</th><th>Duração</th></tr></thead>
          <tbody>
            {data.recent.map((s, i) => (
              <tr key={i}>
                <td>{new Date(s.start).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}<span>{PAISES[s.country] ?? s.country} · {s.device}</span></td>
                <td>{s.src}</td>
                <td>{s.pages.map(name).join(" → ")}{s.clicks.length > 0 && <span className="bo-good">Clicou: {s.clicks.join(", ")}</span>}</td>
                <td>{s.mins < 1 ? "< 1 min" : `${s.mins} min`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function List({ title, rows, empty }: { title: string; rows: KV[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="bo-panel bo-an-list">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="bo-note">{empty ?? "Sem dados ainda."}</p> : rows.map((r) => (
        <div key={r.k} className="bo-an-row">
          <span>{r.k}</span><em>{r.v}</em>
          <i style={{ width: `${(r.v / max) * 100}%` }} />
        </div>
      ))}
    </div>
  );
}
