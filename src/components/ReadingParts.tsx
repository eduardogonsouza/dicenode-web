import type { ReactNode } from "react";

export function CatalogSectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-baseline justify-between gap-3 m-0 pb-1.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] [border-bottom:1px_solid_var(--line)]">
      {children}
    </h3>
  );
}

export function CatalogProse({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 [font:500_var(--text-control)/1.6_var(--font-sans)] whitespace-pre-line in-data-catalog-version:text-[length:var(--text-lg)] in-data-catalog-version:leading-[1.5]">
      {children}
    </p>
  );
}

export function CatalogFold({ children }: { children: ReactNode }) {
  return (
    <details className="[&_summary]:w-fit [&_summary]:[font:700_var(--text-lg)/1.4_var(--font-sans)] [&_summary]:underline [&_summary]:[text-underline-offset:4px] [&_summary]:cursor-pointer [&[open]_summary]:mb-3">
      {children}
    </details>
  );
}

export type Stat = readonly [label: string, value: ReactNode];

const isShown = (value: ReactNode) =>
  value !== null && value !== undefined && value !== "" && value !== false;

export function Stats({ items }: { items: readonly Stat[] }) {
  const shown = items.filter(([, value]) => isShown(value));
  if (shown.length === 0) {
    return null;
  }
  return (
    <dl className="grid [grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr))] gap-[14px_22px] m-0 [&>div]:min-w-0 [&>div]:pt-2 [&>div]:[border-top:1px_solid_var(--line-strong)] [&_dt]:[font:600_var(--text-xs)/1.3_var(--font-sans)] [&_dt]:text-muted [&_dd]:m-[4px_0_0] [&_dd]:[font:700_var(--text-display-sm)/1.3_var(--font-sans)] [&_dd]:wrap-anywhere">
      {shown.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3" aria-label={title}>
      <CatalogSectionTitle>{title}</CatalogSectionTitle>
      {children}
    </section>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  if (children === null || children === undefined || children === "" || children === false) {
    return null;
  }
  return <CatalogProse>{children}</CatalogProse>;
}

export function Block({
  title,
  tag,
  children,
}: {
  title: string;
  tag?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5 p-[12px_14px_14px] bg-bg border border-solid border-line rounded-md [&_h4]:flex [&_h4]:flex-wrap [&_h4]:items-baseline [&_h4]:gap-[4px_10px] [&_h4]:m-0 [&_h4]:[font:800_var(--text-display-sm)/1.3_var(--font-sans)]">
      <h4>
        {tag && (
          <span className="[font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted">{tag}</span>
        )}
        {title}
      </h4>
      <Prose>{children}</Prose>
    </div>
  );
}
