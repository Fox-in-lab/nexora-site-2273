import { Link } from "wouter";
import { ArrowUpRight, Plus } from "lucide-react";
import { AdminShell, AdminState } from "../components/admin-shell";
import { useQuotes } from "../queries/backoffice";
import { calculateQuote, currency } from "../../shared/pricing";
export const statuses: Record<string, string> = {
  draft: "Rascunho",
  sent: "Enviado",
  accepted: "Aceite",
  "in-progress": "Em execução",
  completed: "Concluído",
};
export default function AdminDashboard() {
  return (
    <AdminShell>
      <Dashboard />
    </AdminShell>
  );
}
function Dashboard() {
  const query = useQuotes();
  if (query.isLoading) return <AdminState />;
  if (query.error) return <AdminState error={query.error.message} />;
  const rows = query.data ?? [];
  const total = rows.reduce((s, r) => s + calculateQuote(r.data).net, 0);
  const costs = rows.reduce((s, r) => s + calculateQuote(r.data).cost, 0);
  return (
    <div className="bo-content">
      <div className="bo-page-heading">
        <div>
          <span className="eyebrow">VISÃO GERAL</span>
          <h1>Ideias, com números.</h1>
          <p>Da primeira estimativa ao custo real. Sem perder a margem.</p>
        </div>
        <Link href="/backoffice/new" className="bo-primary">
          <Plus size={17} />
          Novo orçamento
        </Link>
      </div>
      <div className="bo-metrics">
        <article>
          <span>Orçamentos</span>
          <strong>{rows.length}</strong>
          <small>Todos os estados</small>
        </article>
        <article>
          <span>Propostas · sem IVA</span>
          <strong>{currency(total)}</strong>
          <small>Não representa faturação</small>
        </article>
        <article>
          <span>Custos estimados</span>
          <strong>{currency(costs)}</strong>
          <small>Desenvolvimento, sem recorrência</small>
        </article>
        <article>
          <span>Resultado estimado</span>
          <strong>{currency(total - costs)}</strong>
          <small>Antes de impostos e custos não registados</small>
        </article>
      </div>
      <div className="bo-section-title">
        <h2>Projetos e orçamentos</h2>
        <span>{rows.length} registos</span>
      </div>
      {rows.length === 0 ? (
        <div className="bo-empty">
          <FileEmpty />
          <h2>O primeiro projeto começa aqui.</h2>
          <p>Escolhe um serviço, define o âmbito e constrói um orçamento com margem protegida.</p>
          <Link href="/backoffice/new" className="bo-secondary">
            Criar orçamento <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="bo-table-wrap">
          <table className="bo-table">
            <thead>
              <tr>
                <th>Projeto / cliente</th>
                <th>Estado</th>
                <th>Valor sem IVA</th>
                <th>Margem estimada</th>
                <th>Atualização</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const p = calculateQuote(row.data);
                return (
                  <tr key={row.id}>
                    <td aria-label={row.data.title}>
                      <Link href={`/backoffice/quotes/${row.id}`}>
                        <strong>{row.data.title}</strong>
                        <span>
                          {row.data.clientName} · {row.reference}
                        </span>
                      </Link>
                    </td>
                    <td>
                      <span className="bo-badge">{statuses[row.data.status]}</span>
                    </td>
                    <td>{currency(p.net)}</td>
                    <td className="bo-good">{p.margin.toFixed(1)}%</td>
                    <td>{new Date(row.updatedAt).toLocaleDateString("pt-PT")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="bo-callout">
        <strong>IA com margem. Não com promessas ilimitadas.</strong>
        <p>
          O custo dos créditos de IA entra em euros. A venda usa o multiplicador aprovado de 3×: €10
          de consumo → €30 de venda. A margem bruta desta componente é 66,7%, antes de outros
          custos. O consumo dos utilizadores depois da entrega é separado do desenvolvimento.
        </p>
        <Link href="/backoffice/settings">Ver preços e metodologia →</Link>
      </div>
    </div>
  );
}
function FileEmpty() {
  return (
    <span className="bo-empty-mark" aria-hidden="true">
      N<span>×</span>
    </span>
  );
}
