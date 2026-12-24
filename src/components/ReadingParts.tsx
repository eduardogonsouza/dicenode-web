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
