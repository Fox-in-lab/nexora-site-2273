import { useState, type FormEvent } from "react";
import { Save, Plus, Link2, Copy, ExternalLink } from "lucide-react";
import { AdminShell, AdminState } from "../components/admin-shell";
import { MoneyField, TextField, FieldSet } from "../components/admin-fields";
import {
  useSettings,
  useSaveSettings,
  useCatalogShare,
  useCatalogShares,
  useRevoke,
} from "../queries/backoffice";
import { settingsSchema, type Settings, currency, cents } from "../../shared/pricing";
export default function AdminSettings() {
  return (
    <AdminShell>
      <SettingsLoader />
    </AdminShell>
  );
}
function SettingsLoader() {
  const q = useSettings();
  if (q.isLoading) return <AdminState />;
  if (q.error) return <AdminState error={q.error.message} />;
  return q.data ? <SettingsEditor initial={q.data} /> : <AdminState />;
}
function SettingsEditor({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);
  const save = useSaveSettings();
  const change = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setS((old) => ({ ...old, [key]: value }));
    setDirty(true);
    setNotice("");
  };
  async function submit(e: FormEvent) {
    e.preventDefault();
    const parsed = settingsSchema.safeParse(s);
    if (!parsed.success) {
      setNotice(parsed.error.issues[0]?.message ?? "Verifica os campos.");
      return;
    }
    try {
      await save.mutateAsync(s);
      setDirty(false);
      setNotice("Tabela e regras guardadas. Aplicam-se apenas a novos orçamentos.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Não foi possível guardar.");
    }
  }
  function serviceChange(index: number, key: string, value: string | number) {
    change(
      "services",
      s.services.map((item, i) => (i === index ? { ...item, [key]: value } : item)),
    );
  }
  return (
    <div className="bo-content">
      <div className="bo-page-heading">
        <div>
          <span className="eyebrow">PRICING / NEXORA</span>
          <h1>Valor, com método.</h1>
          <p>
            Preços sugeridos pela Nexora. Não são uma pesquisa de mercado nem um compromisso de
            preço fixo.
          </p>
        </div>
      </div>
      <form onSubmit={submit}>
        <FieldSet number="01" title="Regras base">
          <div className="bo-form-grid bo-three-columns">
            <MoneyField
              label="Honorário / hora (€)"
              value={s.hourlyRate}
              onChange={(v) => change("hourlyRate", v)}
            />
            <MoneyField
              label="Custo interno / hora (€)"
              value={s.internalHourlyCost}
              onChange={(v) => change("internalHourlyCost", v)}
              hint="Estimativa inicial de €30/h. Ajustar ao custo real."
            />
            <MoneyField
              label="Contingência (%)"
              value={s.contingency}
              onChange={(v) => change("contingency", v)}
              max={90}
            />
            <MoneyField
              label="Margem bruta mínima (%)"
              value={s.targetMargin}
              onChange={(v) => change("targetMargin", v)}
              max={90}
            />
            <MoneyField
              label="IA · multiplicador"
              value={s.aiMultiplier}
              onChange={(v) => change("aiMultiplier", v)}
              max={20}
            />
            <MoneyField
              label="IVA base (%)"
              value={s.vat}
              onChange={(v) => change("vat", v)}
              max={40}
            />
          </div>
          <p className="bo-note">
            Base aprovada: €65/h, contingência 15%, IA 3×. Proponho margem mínima global de 40% e
            custo interno inicial de €30/h; ambos são hipóteses editáveis. IVA inicia em 0% apenas
            para não presumir uma sede fiscal: confirmar antes de enviar propostas.
          </p>
        </FieldSet>
        <FieldSet
          number="02"
          title="Tabela de serviços"
          description="Valores mínimos de referência, sem IVA. O orçamento detalhado pode ser superior conforme esforço, IA, risco e âmbito."
        >
          {s.services.map((service, index) => (
            <article className="bo-service-editor" key={service.id}>
              <div className="bo-service-number">
                {String(index + 1).padStart(2, "0")}
                <strong>{currency(cents(service.minimum))}</strong>
                <span>a partir de · sem IVA</span>
              </div>
              <div className="bo-service-fields">
                <div className="bo-form-grid">
                  <TextField
                    label="Serviço · PT"
                    value={service.name}
                    onChange={(v) => serviceChange(index, "name", v)}
                    required
                  />
                  <TextField
                    label="Service · EN"
                    value={service.nameEn}
                    onChange={(v) => serviceChange(index, "nameEn", v)}
                    required
                  />
                  <MoneyField
                    label="Preço de referência (€)"
                    value={service.minimum}
                    onChange={(v) => serviceChange(index, "minimum", v)}
                  />
                  <MoneyField
                    label="Horas-base estimadas"
                    value={service.hours}
                    max={10000}
                    onChange={(v) => serviceChange(index, "hours", v)}
                  />
                  <TextField
                    label="Prazo indicativo"
                    value={service.delivery}
                    onChange={(v) => serviceChange(index, "delivery", v)}
                  />
                </div>
                <div className="bo-form-grid">
                  <TextField
                    label="Âmbito-base · PT"
                    value={service.description}
                    onChange={(v) => serviceChange(index, "description", v)}
                    area
                  />
                  <TextField
                    label="Base scope · EN"
                    value={service.descriptionEn}
                    onChange={(v) => serviceChange(index, "descriptionEn", v)}
                    area
                  />
                </div>
              </div>
            </article>
          ))}
          <button
            type="button"
            className="bo-secondary"
            onClick={() =>
              change("services", [
                ...s.services,
                {
                  id: crypto.randomUUID(),
                  name: "Novo serviço",
                  nameEn: "New service",
                  description: "",
                  descriptionEn: "",
                  minimum: 0,
                  hours: 0,
                  delivery: "",
                },
              ])
            }
          >
            <Plus size={15} />
            Adicionar serviço
          </button>
        </FieldSet>
        <FieldSet number="03" title="Condições e honorários">
          <div className="bo-form-grid">
            <TextField
              label="Condições · PT"
              value={s.paymentTerms}
              onChange={(v) => change("paymentTerms", v)}
              area
            />
            <TextField
              label="Terms · EN"
              value={s.paymentTermsEn}
              onChange={(v) => change("paymentTermsEn", v)}
              area
            />
          </div>
        </FieldSet>
        <button className="bo-primary" disabled={save.isPending}>
          <Save size={16} />
          {save.isPending ? "A guardar…" : "Guardar tabela e regras"}
        </button>
        {notice && (
          <p className="bo-notice" role="alert">
            {notice}
          </p>
        )}
      </form>
      <CatalogSharing dirty={dirty} />
      <section className="bo-panel bo-method">
        <div className="bo-panel-heading">
          <span>05</span>
          <div>
            <h2>Metodologia de preço e margem</h2>
            <p>Para orçamentar sem confundir faturação, custos e lucro.</p>
          </div>
        </div>
        <ol>
          <li>
            <strong>Trabalho:</strong> horas × honorário de venda. Separadamente, horas × custo
            interno estimado.
          </li>
          <li>
            <strong>IA no desenvolvimento:</strong> custo real dos créditos em euros × multiplicador
            de venda. Não há tarifa fictícia por token.
          </li>
          <li>
            <strong>Custos não-IA:</strong> custo ÷ (1 − margem mínima). Ex.: custo de €100, margem
            40% → preço mínimo €166,67.
          </li>
          <li>
            <strong>Desconto:</strong> apenas na componente não-IA, sem ultrapassar a margem mínima;
            depois soma-se a venda de IA.
          </li>
          <li>
            <strong>Contingência e piso:</strong> acrescentar reserva sobre a base e escolher o
            maior entre o resultado, o mínimo do serviço e o piso global de margem.
          </li>
          <li>
            <strong>IVA:</strong> calculado à parte. Não entra na receita líquida nem no resultado.
          </li>
          <li>
            <strong>Operação:</strong> orçamento mensal separado; IA com teto e reforços pré-pagos.
            Sem consumo ilimitado.
          </li>
          <li>
            <strong>Custos reais:</strong> registar gastos e recebimentos por fase. O saldo de caixa
            não equivale ao lucro final; faltam os custos ainda não registados.
          </li>
        </ol>
        <div className="bo-callout">
          <strong>Margem ≠ acréscimo sobre custo</strong>
          <p>
            IA a 3× dá um acréscimo de 200% sobre o custo, mas uma margem bruta de 66,7% sobre a
            venda. Honorários, gestão, suporte, impostos e custos gerais continuam a exigir
            cobertura.
          </p>
        </div>
        <p className="bo-note">
          Recomendação comercial: delimitar entregáveis, duas rondas de revisão onde aplicável,
          alterações por orçamento adicional, despesas de terceiros separadas e 50% / 30% / 20% por
          marcos. Confirmar termos legais e fiscais antes de contratar. O sistema não envia emails,
          não cobra clientes e não integra automaticamente consumos da plataforma.
        </p>
      </section>
    </div>
  );
}
function CatalogSharing({ dirty }: { dirty: boolean }) {
  const create = useCatalogShare();
  const query = useCatalogShares();
  const revoke = useRevoke();
  const [language, setLanguage] = useState<"pt" | "en">("en");
  const [days, setDays] = useState(30);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  return (
    <section className="bo-panel">
      <div className="bo-panel-heading">
        <span>04</span>
        <div>
          <h2>Enviar a tabela comercial</h2>
          <p>
            Partilha apenas serviços, preços de referência e condições. Custos, horas internas e
            multiplicadores ficam privados.
          </p>
        </div>
      </div>
      <div className="bo-share-controls">
        <label htmlFor="catalog-language">
          Idioma
          <select
            id="catalog-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as "pt" | "en")}
          >
            <option value="en">English</option>
            <option value="pt">Português</option>
          </select>
        </label>
        <label htmlFor="catalog-days">
          Validade (dias)
          <input aria-label="Validade (dias)"
            id="catalog-days"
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
          disabled={dirty || create.isPending || days < 1 || days > 90}
          onClick={async () => {
            try {
              const r = await create.mutateAsync({ days, language });
              setUrl(window.location.origin + r.path);
              setCopied(false);
            } catch {
              /* mutation renders error below */
            }
          }}
        >
          <Link2 size={16} />
          {create.isPending ? "A gerar…" : "Gerar link da tabela"}
        </button>
      </div>
      {dirty && <p className="bo-warning">Guarda a tabela antes de criar o link.</p>}
      {create.error && <p className="bo-error">{create.error.message}</p>}
      {url && (
        <div className="bo-share-result">
          <label htmlFor="catalog-url">
            Link comercial
            <input aria-label="Link comercial" id="catalog-url" value={url} readOnly onFocus={(e) => e.target.select()} />
          </label>
          <button
            className="bo-secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url);
                setCopied(true);
              } catch {
                setCopyError("Seleciona e copia o link acima.");
              }
            }}
          >
            <Copy size={15} />
            {copied ? "Copiado" : "Copiar"}
          </button>
          <a className="bo-secondary" href={url} target="_blank" rel="noreferrer">
            Abrir / imprimir PDF
            <ExternalLink size={15} />
          </a>
        </div>
      )}
      {copyError && <p className="bo-note">{copyError}</p>}
      {query.isLoading ? (
        <p>A carregar links…</p>
      ) : query.error ? (
        <p className="bo-error">{query.error.message}</p>
      ) : (
        (query.data ?? []).map((row) => (
          <div className="bo-share-row" key={row.id}>
            <span>
              {row.revokedAt ? "Revogado" : row.expiresAt < Date.now() ? "Expirado" : "Ativo"} ·
              válido até {new Date(row.expiresAt).toLocaleDateString("pt-PT")}
            </span>
            {!row.revokedAt && (
              <button
                className="bo-text-button"
                disabled={revoke.isPending}
                onClick={() => {
                  if (window.confirm("Revogar este link comercial?")) revoke.mutate({ id: row.id });
                }}
              >
                Revogar
              </button>
            )}
          </div>
        ))
      )}
      {revoke.error && <p className="bo-error">{revoke.error.message}</p>}
    </section>
  );
}
