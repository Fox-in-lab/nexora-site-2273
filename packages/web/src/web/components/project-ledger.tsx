import { useState, type FormEvent } from "react";
import { Trash2, Plus } from "lucide-react";
import { useQuote, useAddEntry, useRemoveEntry } from "../queries/backoffice";
import { calculateQuote, currency, cents } from "../../shared/pricing";
import { AdminState } from "./admin-shell";
const categories: Record<string, string> = {
  labor: "Trabalho",
  "ai-development": "IA · desenvolvimento",
  "ai-runtime": "IA · utilizadores",
  infrastructure: "Infraestrutura",
  other: "Outros",
  payment: "Recebimento",
};
export function ProjectLedger({
  quoteId,
  price,
}: {
  quoteId: string;
  price: ReturnType<typeof calculateQuote>;
}) {
  const query = useQuote(quoteId);
  const add = useAddEntry();
  const remove = useRemoveEntry();
  const [error, setError] = useState("");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [period, setPeriod] = useState<"development" | "recurring">("development");
  if (query.isLoading) return <AdminState />;
  if (query.error) return <AdminState error={query.error.message} />;
  const entries = query.data?.entries ?? [];
  const total = (kind: string, period: string) =>
    entries.filter((e) => e.kind === kind && e.period === period).reduce((s, e) => s + e.amount, 0);
  const developmentCost = total("expense", "development");
  const developmentIncome = total("income", "development");
  const recurringCost = total("expense", "recurring");
  const recurringIncome = total("income", "recurring");
  const currentMonth = new Date().toISOString().slice(0,7);
  const actualDevAi = entries.filter(e=>e.kind==='expense'&&e.period==='development'&&e.category==='ai-development').reduce((sum,e)=>sum+e.amount,0);
  const actualRuntimeAi = entries.filter(e=>e.kind==='expense'&&e.period==='recurring'&&e.category==='ai-runtime'&&e.date.startsWith(currentMonth)).reduce((sum,e)=>sum+e.amount,0);
  const multiplier=query.data?.data.aiMultiplier??3;
  const actualDevAiSale=Math.ceil(actualDevAi*multiplier);
  const runtimeLimit=cents(query.data?.data.monthlyAiBudget??0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      await add.mutateAsync({
        quoteId,
        kind,
        period,
        category: kind === "income" ? "payment" : (String(data.get("category")) as "labor"),
        description: String(data.get("description")),
        amount: Number(data.get("amount")),
        date: String(data.get("date")),
      });
      form.reset();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível registar.");
    }
  }
  return (
    <section className="bo-panel bo-ledger">
      <div className="bo-panel-heading">
        <span>07</span>
        <div>
          <h2>Custos reais e recebimentos</h2>
          <p>
            Registo manual em euros. Sem IVA recuperável nos custos; recebimentos sem IVA. Não é um
            sistema de faturação.
          </p>
        </div>
      </div>
      <div className="bo-metrics bo-small-metrics">
        <article>
          <span>Desenvolvimento · gasto real</span>
          <strong>{currency(developmentCost)}</strong>
          <small>Estimado: {currency(price.cost)}</small>
        </article>
        <article>
          <span>Desenvolvimento · recebido</span>
          <strong>{currency(developmentIncome)}</strong>
          <small>Saldo de caixa: {currency(developmentIncome - developmentCost)}</small>
        </article>
        <article>
          <span>Resultado ao preço proposto</span>
          <strong className={price.net - developmentCost < 0 ? "bo-error" : ""}>
            {currency(price.net - developmentCost)}
          </strong>
          <small>Preço sem IVA menos custos já registados; não lucro final</small>
        </article>
        <article>
          <span>Operação · saldo acumulado</span>
          <strong>{currency(recurringIncome - recurringCost)}</strong>
          <small>
            Recebido {currency(recurringIncome)} · gasto {currency(recurringCost)}
          </small>
        </article>
      </div>
      {(developmentCost>price.cost||actualDevAiSale>price.aiSale)&&<p className="bo-warning">Custos acima do previsto. IA no desenvolvimento: custo real {currency(actualDevAi)}, venda mínima para manter o multiplicador {currency(actualDevAiSale)} (reservado na proposta: {currency(price.aiSale)}). Rever o âmbito ou negociar um adicional antes de continuar; o sistema não aumenta automaticamente um preço já contratado.</p>}
      {actualRuntimeAi>runtimeLimit&&<p className="bo-warning">IA dos utilizadores em {currentMonth}: {currency(actualRuntimeAi)} de custo, acima do teto mensal de {currency(runtimeLimit)}. Suspender consumo ou aprovar reforço pré-pago. Venda mínima do reforço: {currency(Math.ceil((actualRuntimeAi-runtimeLimit)*multiplier))}. Este alerta é contabilístico; não bloqueia automaticamente outra app.</p>}
      <form className="bo-ledger-form" onSubmit={submit}>
        <label htmlFor="entry-kind">
          Movimento
          <select
            id="entry-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as "expense" | "income")}
          >
            <option value="expense">Gasto</option>
            <option value="income">Recebimento</option>
          </select>
        </label>
        <label htmlFor="entry-period">
          Fase
          <select
            id="entry-period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as "development" | "recurring")}
          >
            <option value="development">Desenvolvimento</option>
            <option value="recurring">Operação recorrente</option>
          </select>
        </label>
        <label htmlFor="entry-category">
          Categoria
          <select aria-label="Categoria" id="entry-category" name="category" disabled={kind === "income"}>
            {Object.entries(categories)
              .filter(([k]) => k !== "payment")
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
        </label>
        <label htmlFor="entry-amount">
          Valor sem IVA (€)
          <input aria-label="Valor sem IVA (€)"
            id="entry-amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            max="1000000"
            required
          />
        </label>
        <label htmlFor="entry-date">
          Data
          <input aria-label="Data"
            id="entry-date"
            name="date"
            type="date"
            required
            defaultValue={new Date().toISOString().slice(0, 10)}
          />
        </label>
        <label htmlFor="entry-description" className="bo-wide">
          Descrição / referência do consumo
          <input aria-label="Descrição / referência do consumo"
            id="entry-description"
            name="description"
            required
            maxLength={500}
            placeholder="Ex.: créditos de IA usados no desenvolvimento — lote de outubro"
          />
        </label>
        <button className="bo-secondary" disabled={add.isPending}>
          <Plus size={15} />
          {add.isPending ? "A registar…" : "Registar movimento"}
        </button>
      </form>
      {(error || remove.error) && (
        <p className="bo-error" role="alert">
          {error || remove.error?.message}
        </p>
      )}
      {entries.length > 0 ? (
        <div className="bo-table-wrap">
          <table className="bo-table">
            <thead>
              <tr>
                <th>Data / fase</th>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Valor</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    {entry.date}
                    <span>{entry.period === "development" ? "Desenvolvimento" : "Operação"}</span>
                  </td>
                  <td>{entry.description}</td>
                  <td>{categories[entry.category]}</td>
                  <td className={entry.kind === "income" ? "bo-good" : ""}>
                    {entry.kind === "income" ? "+" : "−"}
                    {currency(entry.amount)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="bo-icon"
                      aria-label={`Eliminar ${entry.description}`}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (
                          window.confirm("Eliminar este movimento? Esta ação não pode ser anulada.")
                        )
                          remove.mutate({ id: entry.id });
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="bo-note">
          Ainda não há movimentos. Regista os custos efetivos, incluindo o trabalho interno, para
          não sobrestimar o resultado.
        </p>
      )}
      <div className="bo-callout">
        <strong>Como contabilizar créditos de IA</strong>
        <p>
          Custo efetivo = créditos consumidos × custo por crédito do lote adquirido. Se houver
          vários lotes, usa custo médio ponderado. Regista o valor em euros e a referência. Não
          somes o preço de venda como gasto. Créditos incluídos numa subscrição também precisam de
          uma imputação consistente; não são automaticamente grátis.
        </p>
      </div>
    </section>
  );
}
