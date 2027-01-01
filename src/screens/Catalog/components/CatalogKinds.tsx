import { Link } from "react-router";
import { countByKind } from "@/utils/catalog/give";
import type { KindSpec } from "@/utils/catalog/kinds";
import type { CatalogSystem } from "@/utils/catalog/systems";
import type { CatalogEntry } from "@/types/ordem";

interface CatalogKindsProps {
  kinds: readonly KindSpec[];
  entries: readonly CatalogEntry[];
  current: KindSpec | null;
  suffix: string;
  groups: CatalogSystem["groups"];
  showsZero: boolean;
}

export function CatalogKinds({
  kinds,
  entries,
  current,
  suffix,
  groups,
  showsZero,
}: CatalogKindsProps) {
  const counts = countByKind(entries);
  const shown = groups.filter((group) => kinds.some(({ kind }) => group.kinds.includes(kind)));
  return (
    <nav
      className="grid grid-cols-3 md:grid-cols-1 gap-1.5 md:gap-0.5 md:sticky md:top-6 md:max-h-[calc(100dvh-48px)] md:overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]"
      aria-label="Categorias"
    >
      {shown.map((group) => (
        <section key={group.label} className="contents md:grid gap-0.5 not-first:pt-3">
          <h2 className="hidden md:block m-0 px-3 pb-1 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted">
            {group.label}
          </h2>
          {kinds
            .filter(({ kind }) => group.kinds.includes(kind))
            .map((spec) => (
              <Link
                key={spec.kind}
                to={`/catalogo/${spec.path}${suffix}`}
                aria-current={spec === current ? "page" : undefined}
                className="flex items-center justify-between gap-1.5 min-w-0 min-h-11 md:min-h-[max(40px,var(--control-height,0px))] px-3 max-[361px]:px-2 [font:600_var(--text-sm)/1.35_var(--font-sans)] md:text-[length:var(--text-md)] no-underline border rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] not-aria-[current=page]:text-muted not-aria-[current=page]:border-line max-md:not-aria-[current=page]:bg-surface md:not-aria-[current=page]:border-transparent not-aria-[current=page]:hover:bg-hover not-aria-[current=page]:hover:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2 aria-[current=page]:text-text aria-[current=page]:bg-brand-soft aria-[current=page]:border-brand"
              >
                <span className="min-w-0 wrap-anywhere">{spec.label}</span>
                {(showsZero || counts.has(spec.kind)) && (
                  <span className="[font:400_var(--text-xs)/1_var(--font-stencil)]">
                    {counts.get(spec.kind) ?? 0}
                  </span>
                )}
              </Link>
            ))}
        </section>
      ))}
    </nav>
  );
}
