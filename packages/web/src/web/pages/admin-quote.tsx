import { useState, type FormEvent } from "react";
import { useParams, useLocation, Link } from "wouter";
import { Save, ArrowLeft } from "lucide-react";
import { AdminShell, AdminState } from "../components/admin-shell";
import { MoneyField, TextField, FieldSet } from "../components/admin-fields";
import { ProjectLedger } from "../components/project-ledger";
import { ProposalSharing } from "../components/proposal-sharing";
import { useSettings, useQuote, useSaveQuote } from "../queries/backoffice";
import {
  calculateQuote,
  currency,
  quoteSchema,
  type QuoteInput,
  type Settings,
} from "../../shared/pricing";
import { statuses } from "./admin-dashboard";

export default function AdminQuote() {
  return (
    <AdminShell>
      <QuoteLoader />
    </AdminShell>
  );
}
function QuoteLoader() {
  const { id } = useParams<{ id?: string }>();
  const settings = useSettings();
  const query = useQuote(id ?? "");
  if (settings.isLoading || (id && query.isLoading)) return <AdminState />;
  if (settings.error || query.error)
    return <AdminState error={settings.error?.message ?? query.error?.message} />;
  if (!settings.data) return <AdminState />;
  return (
    <QuoteEditor
      key={id ?? "new"}
      id={id}
      settings={settings.data}
      initial={query.data?.data}
      initialRevision={query.data?.revision}
      reference={query.data?.reference}
    />
  );
}
function newQuote(s: Settings): QuoteInput {
  const service = s.services[0];
  return {
    title: "",
    clientName: "",
    clientEmail: "",
    serviceId: service.id,
    language: "pt",
    scope: service.description,
    exclusions:
      "Conteúdos, licenças e serviços de terceiros não expressamente incluídos. Pedidos adicionais sujeitos a novo orçamento.",
    delivery: service.delivery,
    terms: s.paymentTerms,
    hours: service.hours,
    hourlyRate: s.hourlyRate,
    internalHourlyCost: s.internalHourlyCost,
    developmentAi: 0,
    infrastructure: 0,
    otherCosts: 0,
    minimumFee: service.minimum,
    contingency: s.contingency,
    targetMargin: s.targetMargin,
    aiMultiplier: s.aiMultiplier,
    discount: 0,
    vat: s.vat,
    monthlyAiBudget: 0,
    monthlyInfraCost: 0,
    monthlyHours: 0,
    status: "draft",
  };
}
function QuoteEditor({
  id,
  settings,
  initial,
  initialRevision,
  reference,
}: {
  id?: string;
  settings: Settings;
  initial?: QuoteInput;
  initialRevision?: number;
  reference?: string;
}) {
  const [q, setQ] = useState<QuoteInput>(initial ?? newQuote(settings));
  const [revision, setRevision] = useState(initialRevision);
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const save = useSaveQuote();
  const [, navigate] = useLocation();
  const p = calculateQuote(q);
  const update = <K extends keyof QuoteInput>(key: K, value: QuoteInput[K]) => {
    setQ((old) => ({ ...old, [key]: value }));
    setDirty(true);
    setNotice("");
  };
  const number = (key: keyof QuoteInput) => (n: number) => update(key, n as never);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = quoteSchema.safeParse(q);
    if (!parsed.success) {
      setNotice(parsed.error.issues[0]?.message ?? "Verifica os campos.");
      return;
    }
    try {
      const row = await save.mutateAsync({ id, revision, data: q });
      setRevision(row.revision);
      setDirty(false);
      setNotice("Orçamento guardado.");
      if (!id) navigate(`/backoffice/quotes/${row.id}`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível guardar.");
    }
  }
  function selectService(value: string) {
    const service = settings.services.find((s) => s.id === value);
    if (!service) return;
    setQ((old) => ({
      ...old,
      serviceId: value,
      hours: service.hours,
      minimumFee: service.minimum,
      scope: old.language === "en" ? service.descriptionEn : service.description,
      delivery: service.delivery,
    }));
    setDirty(true);
  }
  return (
    <div className="bo-content">
      <Link href="/backoffice" className="bo-breadcrumb">
        <ArrowLeft size={14} />
        Orçamentos
      </Link>
      <div className="bo-page-heading">
        <div>
          <span className="eyebrow">{reference ?? "NOVO PROJETO"}</span>
          <h1>{id ? "Construir o orçamento." : "Uma ideia. Um plano."}</h1>
          <p>Custos internos ficam aqui. O cliente só recebe a proposta comercial.</p>
        </div>
        {id && <span className="bo-badge">{statuses[q.status]}</span>}
      </div>
      <form onSubmit={submit} className="bo-quote-layout">
        <div className="bo-editor">
          <FieldSet number="01" title="Projeto e âmbito">
            <div className="bo-form-grid">
              <TextField
                label="Nome do projeto"
                value={q.title}
                onChange={(v) => update("title", v)}
                required
              />
              <TextField
                label="Cliente"
                value={q.clientName}
                onChange={(v) => update("clientName", v)}
                required
              />
              <TextField
                label="Email do cliente (opcional)"
                type="email"
                value={q.clientEmail}
                onChange={(v) => update("clientEmail", v)}
              />
              <label htmlFor="quote-service">
                Serviço de referência
                <select
                  id="quote-service"
                  value={q.serviceId}
                  onChange={(e) => selectService(e.target.value)}
                >
                  {settings.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="quote-language">
                Idioma da proposta
                <select
                  id="quote-language"
                  value={q.language}
                  onChange={(e) => {
                    const lang = e.target.value as "pt" | "en";
                    const service = settings.services.find((s) => s.id === q.serviceId);
                    setQ((old) => ({
                      ...old,
                      language: lang,
                      terms: lang === "en" ? settings.paymentTermsEn : settings.paymentTerms,
                      exclusions: lang === 'en' ? 'Content, licences and third-party services not expressly included. Additional requests are subject to a separate quote.' : 'Conteúdos, licenças e serviços de terceiros não expressamente incluídos. Pedidos adicionais sujeitos a novo orçamento.',
                      scope: service
                        ? lang === "en"
                          ? service.descriptionEn
                          : service.description
                        : old.scope,
                    }));
                    setDirty(true);
                  }}
                >
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                </select>
                <small>A mudança aplica o âmbito-base e condições do idioma escolhido.</small>
              </label>
              <label htmlFor="quote-status">
                Estado
                <select
                  id="quote-status"
                  value={q.status}
                  onChange={(e) => update("status", e.target.value as QuoteInput["status"])}
                >
                  {Object.entries(statuses).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <TextField
              label="Âmbito e entregáveis — visível ao cliente"
              value={q.scope}
              onChange={(v) => update("scope", v)}
              area
              required
            />
            <TextField
              label="Exclusões — visível ao cliente"
              value={q.exclusions}
              onChange={(v) => update("exclusions", v)}
              area
            />
            <TextField
              label="Prazo indicativo — visível ao cliente"
              value={q.delivery}
              onChange={(v) => update("delivery", v)}
            />
          </FieldSet>
          <FieldSet
            number="02"
            title="Trabalho e custos de desenvolvimento"
            description="Custos sem IVA recuperável. O custo interno por hora é uma estimativa editável, não o honorário de venda."
          >
            <div className="bo-form-grid">
              <MoneyField
                label="Horas estimadas"
                value={q.hours}
                onChange={number("hours")}
                max={10000}
              />
              <MoneyField
                label="Honorário de venda / hora (€)"
                value={q.hourlyRate}
                onChange={number("hourlyRate")}
              />
              <MoneyField
                label="Custo interno / hora (€)"
                value={q.internalHourlyCost}
                onChange={number("internalHourlyCost")}
              />
              <MoneyField
                label="IA no desenvolvimento · custo (€)"
                value={q.developmentAi}
                onChange={number("developmentAi")}
                hint="Créditos de IA consumidos, valorizados em euros."
              />
              <MoneyField
                label="Infraestrutura inicial · custo (€)"
                value={q.infrastructure}
                onChange={number("infrastructure")}
              />
              <MoneyField
                label="Outros custos iniciais (€)"
                value={q.otherCosts}
                onChange={number("otherCosts")}
              />
            </div>
          </FieldSet>
          <FieldSet
            number="03"
            title="Regras comerciais"
            description="O desconto só afeta honorários e custos não-IA, e é limitado pela margem mínima. A IA mantém o multiplicador."
          >
            <div className="bo-form-grid">
              <MoneyField
                label="Preço mínimo do serviço (€)"
                value={q.minimumFee}
                onChange={number("minimumFee")}
              />
              <MoneyField
                label="Contingência (%)"
                value={q.contingency}
                onChange={number("contingency")}
                max={90}
              />
              <MoneyField
                label="Margem bruta mínima (%)"
                value={q.targetMargin}
                onChange={number("targetMargin")}
                max={90}
              />
              <MoneyField
                label="IA · multiplicador de custo"
                value={q.aiMultiplier}
                onChange={number("aiMultiplier")}
                max={20}
              />
              <MoneyField
                label="Desconto pedido (%)"
                value={q.discount}
                onChange={number("discount")}
                max={90}
              />
              <MoneyField
                label="IVA (%)"
                value={q.vat}
                onChange={number("vat")}
                max={40}
                hint="0% não significa automaticamente isenção. Confirmar o tratamento fiscal."
              />
            </div>
            {p.discountLimited && (
              <p className="bo-warning">O desconto foi limitado para preservar a margem mínima.</p>
            )}
          </FieldSet>
          <FieldSet
            number="04"
            title="Operação mensal e IA dos utilizadores"
            description="Separado do desenvolvimento. Não equivale a consumo ilimitado nem a um número fixo de mensagens."
          >
            <div className="bo-form-grid">
              <MoneyField
                label="IA mensal incluída · custo máximo (€)"
                value={q.monthlyAiBudget}
                onChange={number("monthlyAiBudget")}
              />
              <MoneyField
                label="Infraestrutura mensal · custo (€)"
                value={q.monthlyInfraCost}
                onChange={number("monthlyInfraCost")}
              />
              <MoneyField
                label="Horas mensais de manutenção"
                value={q.monthlyHours}
                onChange={number("monthlyHours")}
                max={1000}
              />
            </div>
            <p className="bo-note">
              O cliente recebe {currency(p.monthlyAiSale)} de créditos comerciais de IA por mês,
              correspondentes ao teto interno de {currency(Math.round(q.monthlyAiBudget * 100))}. Ao
              atingir o limite: bloquear ou vender um reforço pré-pago, nunca continuar sem
              aprovação. Este módulo calcula e regista custos; não controla automaticamente o
              consumo nas apps dos clientes.
            </p>
          </FieldSet>
          <FieldSet number="05" title="Condições da proposta">
            <TextField
              label="Pagamento, revisões e condições — visível ao cliente"
              value={q.terms}
              onChange={(v) => update("terms", v)}
              area
            />
          </FieldSet>
        </div>
        <aside className="bo-price-summary">
          <span className="eyebrow">ESTIMATIVA / SEM IVA</span>
          <h2>{currency(p.net)}</h2>
          <p>Desenvolvimento e entrega</p>
          <dl>
            <div>
              <dt>Trabalho · custo interno</dt>
              <dd>{currency(p.laborCost)}</dd>
            </div>
            <div>
              <dt>IA · custo / venda</dt>
              <dd>
                {currency(p.aiCost)} / {currency(p.aiSale)}
              </dd>
            </div>
            <div>
              <dt>Custos totais estimados</dt>
              <dd>{currency(p.cost)}</dd>
            </div>
            <div>
              <dt>Contingência calculada</dt>
              <dd>{currency(p.contingency)}</dd>
            </div>
            <div className="bo-summary-profit">
              <dt>Resultado estimado</dt>
              <dd>{currency(p.profit)}</dd>
            </div>
            <div>
              <dt>Margem bruta</dt>
              <dd>{p.margin.toFixed(1)}%</dd>
            </div>
            <div>
              <dt>IVA {q.vat}%</dt>
              <dd>{currency(p.tax)}</dd>
            </div>
            <div>
              <dt>Total para o cliente</dt>
              <dd>{currency(p.total)}</dd>
            </div>
          </dl>
          {p.monthlyNet > 0 && (
            <div className="bo-monthly-summary">
              <span>Operação mensal · sem IVA</span>
              <strong>
                {currency(p.monthlyNet)}
                <small> / mês</small>
              </strong>
              <span>
                Custo: {currency(p.monthlyCost)} · Resultado: {currency(p.monthlyProfit)}
              </span>
            </div>
          )}
          <button className="bo-primary" disabled={save.isPending}>
            <Save size={16} />
            {save.isPending ? "A guardar…" : dirty ? "Guardar alterações" : "Guardar orçamento"}
          </button>
          {notice && (
            <p className={save.error ? "bo-error" : "bo-notice"} role="alert">
              {notice}
            </p>
          )}
          <small className="bo-note">
            Valores em euros. Resultado antes de impostos e de despesas não registadas. IVA fora das
            margens. Guardar não envia nada ao cliente.
          </small>
        </aside>
      </form>
      {id && (
        <>
          <ProposalSharing quoteId={id} dirty={dirty} />
          <ProjectLedger quoteId={id} price={p} />
        </>
      )}
    </div>
  );
}
