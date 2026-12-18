import { useParams } from "wouter";
import { Printer, ArrowUpRight } from "lucide-react";
import { usePublicProposal } from "../queries/backoffice";
import { usePrivateMetadata } from "../components/admin-shell";
import { currency } from "../../shared/pricing";
export default function PublicProposal() {
  const { token } = useParams<{ token: string }>();
  const query = usePublicProposal(token);
  usePrivateMetadata("Nexora — Commercial proposal");
  if (query.isLoading)
    return (
      <main className="proposal-page">
        <div className="proposal-document">
          <p>Loading proposal… / A carregar proposta…</p>
        </div>
      </main>
    );
  if (query.error || !query.data)
    return (
      <main className="proposal-page">
        <div className="proposal-document">
          <img className="proposal-logo" src="/images/nexora-logo.svg" alt="Nexora" />
          <h1>
            Proposta indisponível.
            <br />
            <em>Proposal unavailable.</em>
          </h1>
          <p>
            O link pode ter expirado ou sido revogado. / This link may have expired or been revoked.
          </p>
          <a className="bo-primary" href="mailto:mail@nexora-labs.tech">
            Contact Nexora <ArrowUpRight size={15} />
          </a>
        </div>
      </main>
    );
  const q = query.data;
  const pt = q.language === "pt";
  const f = (n: number) => currency(n, q.language);
  const date = new Date(q.expiresAt).toLocaleDateString(pt ? "pt-PT" : "en-GB");
  const catalog = q.kind === "catalog";
  return (
    <main className="proposal-page">
      <div className="proposal-toolbar">
        <span>
          {pt ? "DOCUMENTO COMERCIAL" : "COMMERCIAL DOCUMENT"} · {q.reference}
        </span>
        <button onClick={() => window.print()} className="bo-secondary">
          <Printer size={15} />
          {pt ? "Imprimir / guardar PDF" : "Print / save PDF"}
        </button>
      </div>
      <article className="proposal-document">
        <header className="proposal-header">
          <img className="proposal-logo" src="/images/nexora-logo.svg" alt="Nexora" />
          <div>
            <span>{pt ? "Válido até" : "Valid until"}</span>
            <strong>{date}</strong>
          </div>
        </header>
        <span className="eyebrow">
          {catalog
            ? pt
              ? "CAPACIDADES & INVESTIMENTO"
              : "CAPABILITIES & INVESTMENT"
            : pt
              ? "UMA NOVA POSSIBILIDADE"
              : "A NEW POSSIBILITY"}
        </span>
        <h1>{q.title}</h1>
        {q.clientName && (
          <p className="proposal-client">
            {pt ? "Preparado para" : "Prepared for"} <strong>{q.clientName}</strong>
          </p>
        )}
        <p className="proposal-intro">
          {pt
            ? "Independent thinking. Connected technology. Plataformas, apps e SaaS desenvolvidos com propósito."
            : "Independent thinking. Connected technology. Purpose-built platforms, apps and SaaS."}
        </p>
        <section className="proposal-section">
          <h2>
            {catalog
              ? pt
                ? "Como trabalhamos"
                : "How we work"
              : pt
                ? "Âmbito e entregáveis"
                : "Scope and deliverables"}
          </h2>
          <p className="proposal-prewrap">{q.scope}</p>
        </section>
        {catalog ? (
          <section className="proposal-section">
            <h2>{pt ? "Serviços · preços de referência" : "Services · starting prices"}</h2>
            <div className="proposal-services">
              {q.services?.map((s, index) => (
                <article key={index}>
                  <div>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <h3>{s.name}</h3>
                    <p>{s.description}</p>
                    <small>
                      {pt ? "Prazo indicativo" : "Indicative timeline"}: {s.delivery}
                    </small>
                  </div>
                  <strong>
                    <small>{pt ? "a partir de" : "from"}</small>
                    {f(s.minimum)}
                    <small>{pt ? "sem IVA" : "excluding tax"}</small>
                  </strong>
                </article>
              ))}
            </div>
            <div className="proposal-hourly">
              <span>
                {pt ? "Consultoria e evolução por hora" : "Hourly consulting and development"}
              </span>
              <strong>
                {f(q.hourlyRate ?? 0)} / {pt ? "hora" : "hour"}
              </strong>
            </div>
          </section>
        ) : (
          <section className="proposal-investment">
            <div>
              <span className="eyebrow">
                {pt ? "DESENVOLVIMENTO / ENTREGA" : "DEVELOPMENT / DELIVERY"}
              </span>
              <h2>{f(q.net)}</h2>
              <p>{pt ? "Preço sem IVA" : "Price excluding tax"}</p>
            </div>
            <dl>
              <div>
                <dt>{pt ? "Subtotal" : "Subtotal"}</dt>
                <dd>{f(q.net)}</dd>
              </div>
              <div>
                <dt>
                  {pt ? "IVA" : "Tax"} ({q.vat}%)
                </dt>
                <dd>{f(q.tax)}</dd>
              </div>
              <div className="proposal-total">
                <dt>{pt ? "Total" : "Total"}</dt>
                <dd>{f(q.total)}</dd>
              </div>
            </dl>
          </section>
        )}
        {!catalog && q.monthlyNet > 0 && (
          <section className="proposal-section">
            <h2>{pt ? "Operação mensal" : "Monthly operations"}</h2>
            <p className="proposal-monthly-price">
              {f(q.monthlyNet)} <span>/ {pt ? "mês, sem IVA" : "month, excluding tax"}</span>
            </p>
            <p>
              {pt ? "Total mensal com IVA" : "Monthly total including tax"}:{" "}
              <strong>{f(q.monthlyTotal)}</strong>.
            </p>
            {q.monthlyAiAllowance > 0 && (
              <p>
                {pt
                  ? "Inclui um saldo comercial mensal de IA de"
                  : "Includes a monthly AI credit allowance of"}{" "}
                <strong>{f(q.monthlyAiAllowance)}</strong>.{" "}
                {pt
                  ? "O consumo varia conforme o modelo e a operação; não corresponde a um número fixo de mensagens."
                  : "Usage varies by model and operation; it does not correspond to a fixed number of messages."}
              </p>
            )}
            <p>
              {pt
                ? "Não inclui consumo ilimitado. Ao atingir o saldo, o serviço de IA é suspenso ou é proposto um reforço pré-pago, sujeito a aprovação. Serviços de terceiros e alterações de âmbito são acordados separadamente."
                : "Usage is not unlimited. When the allowance is exhausted, AI service is suspended or a prepaid top-up is proposed, subject to approval. Third-party services and scope changes are agreed separately."}
            </p>
          </section>
        )}
        {q.exclusions && (
          <section className="proposal-section">
            <h2>{pt ? "Fora do âmbito" : "Outside the scope"}</h2>
            <p className="proposal-prewrap">{q.exclusions}</p>
          </section>
        )}
        {q.delivery && (
          <section className="proposal-section">
            <h2>{pt ? "Prazo indicativo" : "Indicative timeline"}</h2>
            <p>{q.delivery}</p>
            <p>
              {pt
                ? "A contar da adjudicação, receção dos conteúdos e acessos necessários, e conforme validação do âmbito."
                : "From acceptance and receipt of required content and access, subject to scope validation."}
            </p>
          </section>
        )}
        <section className="proposal-section">
          <h2>{pt ? "Condições comerciais" : "Commercial terms"}</h2>
          <p className="proposal-prewrap">{q.terms}</p>
          <p className="proposal-tax-note">
            {pt
              ? "Valores em euros. O tratamento fiscal deve ser confirmado com a entidade faturante; uma taxa de 0% não constitui, por si, uma declaração de isenção. Esta proposta não é uma fatura nem confirma uma adjudicação."
              : "Prices in euros. Tax treatment must be confirmed with the invoicing entity; a 0% rate does not by itself constitute an exemption statement. This proposal is not an invoice or confirmation of acceptance."}
          </p>
        </section>
        <footer className="proposal-footer">
          <div>
            <em>{pt ? "Vamos construir o próximo passo." : "Let’s build what comes next."}</em>
            <a
              href={`mailto:mail@nexora-labs.tech?subject=${encodeURIComponent(q.reference + " — " + q.title)}`}
            >
              mail@nexora-labs.tech <ArrowUpRight size={16} />
            </a>
          </div>
          <span>
            NEXORA
            <br />
            nexora-labs.tech
          </span>
        </footer>
      </article>
      <p className="proposal-footnote">
        {pt
          ? "Partilha reservada. Este documento reflete os preços e condições à data da sua criação."
          : "Private share. This document reflects pricing and terms at the time it was created."}
      </p>
    </main>
  );
}
