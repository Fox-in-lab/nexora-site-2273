import { useId, type ReactNode } from "react";
export function MoneyField({
  label,
  value,
  onChange,
  max = 1000000,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  max?: number;
  hint?: string;
}) {
  const id = useId();
  return (
    <label htmlFor={id}>
      {label}
      <input
        aria-label={label}
        id={id}
        type="number"
        min="0"
        max={max}
        step="0.01"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function TextField({
  label,
  value,
  onChange,
  area = false,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  area?: boolean;
  type?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <label htmlFor={id}>
      {label}
      {area ? (
        <textarea
          aria-label={label}
          id={id}
          rows={4}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
        />
      ) : (
        <input
          aria-label={label}
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
        />
      )}
    </label>
  );
}
export function FieldSet({
  number,
  title,
  description,
  children,
}: {
  number: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="bo-panel">
      <div className="bo-panel-heading">
        <span>{number}</span>
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
