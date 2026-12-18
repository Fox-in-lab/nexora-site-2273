import { useState } from "react";
import { Copy, Link2, ExternalLink, ShieldCheck } from "lucide-react";
import { useQuote, useShare, useRevoke } from "../queries/backoffice";
export function ProposalSharing({ quoteId, dirty }: { quoteId: string; dirty: boolean }) {
  const query = useQuote(quoteId);
  const share = useShare();
  const revoke = useRevoke();
  const [days, setDays] = useState(30);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  async function create() {
    const result = await share.mutateAsync({ quoteId, days });
    setUrl(window.location.origin + result.path);
    setCopied(false);
  }
  return (
    <section className="bo-panel">
      <div className="bo-panel-heading">
        <span>06</span>
        <div>
          <h2>Proposta para o cliente</h2>
          <p>
            Link privado com prazo de validade. Quem tiver o link consegue abrir a proposta; nunca
            recebe os custos ou margens internas.
          </p>
        </div>
        <ShieldCheck size={23} />
      </div>
      <div className="bo-share-controls">
        <label htmlFor="share-days">
          Validade (dias)
          <input aria-label="Validade (dias)"
            id="share-days"
            type="number"
            min="1"
            max="90"
            step="1"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          />
        </label>
        <button
          className="bo-primary"
          onClick={() => void create().catch(() => {})}
          disabled={dirty || share.isPending || days < 1 || days > 90}
        >
          <Link2 size={16} />
          {share.isPending ? "A gerar…" : "Gerar link da proposta"}
        </button>
      </div>
      {dirty && <p className="bo-warning">Guarda as alterações antes de gerar a proposta.</p>}
      {share.error && (
        <p className="bo-error" role="alert">
          {share.error.message}
        </p>
      )}
      {url && (
        <div className="bo-share-result">
          <label htmlFor="proposal-url">
            Link da proposta
            <input aria-label="Link da proposta" id="proposal-url" value={url} readOnly onFocus={(e) => e.target.select()} />
          </label>
          <button
            className="bo-secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setCopyError("");
              } catch {
                setCopyError("Seleciona e copia o link acima.");
              }
            }}
          >
            <Copy size={15} />
            {copied ? "Copiado" : "Copiar"}
          </button>
          <a className="bo-secondary" href={url} target="_blank" rel="noreferrer">
            Abrir / imprimir PDF <ExternalLink size={15} />
          </a>
        </div>
      )}
      {copyError && <p className="bo-note">{copyError}</p>}
      <p className="bo-note">
        Cada link guarda uma versão fixa da proposta. Alterações futuras não modificam links
        existentes. O link completo só é mostrado ao criar; se o perderes, revoga e cria outro.
      </p>
      {(query.data?.shares ?? []).map((s) => (
        <div className="bo-share-row" key={s.id}>
          <span>
            {s.revokedAt ? "Revogado" : s.expiresAt < Date.now() ? "Expirado" : "Ativo"} · criado{" "}
            {new Date(s.createdAt).toLocaleDateString("pt-PT")} · válido até{" "}
            {new Date(s.expiresAt).toLocaleDateString("pt-PT")}
          </span>
          {!s.revokedAt && (
            <button
              className="bo-text-button"
              disabled={revoke.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    "Revogar este link? O cliente deixará de conseguir abrir a proposta.",
                  )
                )
                  revoke.mutate({ id: s.id });
              }}
            >
              Revogar
            </button>
          )}
        </div>
      ))}
      {revoke.error && <p className="bo-error">{revoke.error.message}</p>}
    </section>
  );
}
