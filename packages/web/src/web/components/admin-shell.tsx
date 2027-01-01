import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { authClient, captureSession } from "../lib/auth";
import { LayoutDashboard, FileText, Settings, LogOut, ArrowUpRight, Images, BarChart3, CalendarClock, MessagesSquare, Mic, PencilLine, Sparkles } from "lucide-react";

export function usePrivateMetadata(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = title;
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow, noarchive";
    document.head.append(meta);
    const canonical = document.querySelector('link[rel="canonical"]');
    const old = canonical?.getAttribute("href");
    canonical?.setAttribute("href", window.location.href.split("?")[0]);
    return () => {
      document.title = previous;
      meta.remove();
      if (old) canonical?.setAttribute("href", old);
    };
  }, [title]);
}
export function AdminShell({ children }: { children: ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  const qc = useQueryClient();
  usePrivateMetadata("Nexora — Backoffice privado");
  if (isPending)
    return (
      <div className="bo-screen">
        <p>A verificar sessão…</p>
      </div>
    );
  if (!session) return <AdminLogin />;
  if (session.user.email.toLowerCase() !== "mail@nexora-labs.tech")
    return (
      <div className="bo-screen">
        <h1>Acesso não autorizado</h1>
        <button
          onClick={() => {
            sessionStorage.removeItem("nexora-session");
            void authClient.signOut();
          }}
        >
          Sair
        </button>
      </div>
    );
  return (
    <div className="bo-app">
      <aside className="bo-sidebar">
        <Link href="/backoffice" className="bo-brand">
          <img src="/images/nexora-logo.svg" alt="Nexora" />
          <span>STUDIO OPERATIONS</span>
        </Link>
        <nav aria-label="Backoffice">
          <Link href="/backoffice">
            <LayoutDashboard size={17} />
            Visão geral
          </Link>
          <Link href="/backoffice/new">
            <FileText size={17} />
            Novo orçamento
          </Link>
          <Link href="/backoffice/settings">
            <Settings size={17} />
            Preços e regras
          </Link>
          <Link href="/backoffice/analise">
            <BarChart3 size={17} />
            Análise
          </Link>
          <Link href="/backoffice/fotografias">
            <Images size={17} />
            Fotografias
          </Link>
          <a href="/pt/feedable/painel/">
            <CalendarClock size={17} />
            Feedable
          </a>
          <a href="/pt/askora/painel/">
            <MessagesSquare size={17} />
            Askora
          </a>
          <a href="/pt/askora/painel/reunioes/">
            <Mic size={17} />
            Dealward
          </a>
          <a href="/pt/askora/painel/brandward/">
            <Sparkles size={17} />
            Brandward
          </a>
          <a href="/pt/askora/painel/sayward/">
            <PencilLine size={17} />
            Sayward
          </a>
        </nav>
        <div className="bo-sidebar-bottom">
          <a href="/">
            Site público <ArrowUpRight size={15} />
          </a>
          <span>mail@nexora-labs.tech</span>
          <button
            onClick={async () => {
              await authClient.signOut();
              sessionStorage.removeItem("nexora-session");
              qc.clear();
            }}
          >
            <LogOut size={15} />
            Terminar sessão
          </button>
        </div>
      </aside>
      <div className="bo-workspace">
        <header className="bo-topbar">
          <span>BACKOFFICE / NEXORA LABS</span>
          <span className="bo-private">Privado · EUR</span>
        </header>
        {children}
      </div>
    </div>
  );
}
function AdminLogin() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const data = new FormData(e.currentTarget);
    try {
      const result = await authClient.signIn.email(
        { email: "mail@nexora-labs.tech", password: String(data.get("password")) },
        { onSuccess: captureSession },
      );
      if (result.error) setError("Não foi possível iniciar sessão. Verifica a palavra-passe.");
    } catch {
      setError("Serviço indisponível. Tenta novamente.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="bo-screen">
      <div className="bo-login">
        <img src="/images/nexora-logo.svg" alt="Nexora" />
        <span className="eyebrow">STUDIO OPERATIONS</span>
        <h1>O lado de dentro.</h1>
        <p>Preços, projetos e margens. Acesso reservado à Nexora.</p>
        <form onSubmit={submit}>
          <label htmlFor="admin-email">
            Email
            <input aria-label="Email"
              id="admin-email"
              type="email"
              value="mail@nexora-labs.tech"
              readOnly
              autoComplete="username"
            />
          </label>
          <label htmlFor="admin-password">
            Palavra-passe
            <input aria-label="Palavra-passe"
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              minLength={12}
            />
          </label>
          <button className="bo-primary" disabled={loading}>
            {loading ? "A entrar…" : "Entrar no backoffice"}
            <ArrowUpRight size={16} />
          </button>
        </form>
        {import.meta.env.VITE_APPLICATION_ID && <button
          className="bo-secondary"
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            setError("");
            try {
              const result = await (authClient as any).managedAuth.signIn({ provider: "google" });
              if (result.error)
                setError("Não foi possível entrar com Google. Usa a palavra-passe.");
            } catch {
              setError("Não foi possível entrar com Google.");
            } finally {
              setLoading(false);
            }
          }}
        >
          Entrar com Google
        </button>}
        {error && (
          <p className="bo-error" role="alert">
            {error}
          </p>
        )}
        <a className="bo-back" href="/">
          Voltar ao site
        </a>
      </div>
    </div>
  );
}
export function AdminState({ error }: { error?: string }) {
  return (
    <div className="bo-content">
      <p className={error ? "bo-error" : ""}>{error ?? "A carregar…"}</p>
      {error && (
        <button className="bo-secondary" onClick={() => window.location.reload()}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}
