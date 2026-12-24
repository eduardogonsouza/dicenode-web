import { Link } from "react-router";
import { countByKind } from "@/utils/catalog/give";
import { KIND_GROUPS, type KindSpec } from "@/utils/catalog/kinds";
import type { CatalogEntry } from "@/types/ordem";

interface CatalogKindsProps {
  kinds: readonly KindSpec[];
  entries: readonly CatalogEntry[];
  current: KindSpec | null;
  suffix: string;
}

export function CatalogKinds({ kinds, entries, current, suffix }: CatalogKindsProps) {
  const counts = countByKind(entries);
  return (
    <nav className="grid gap-4" aria-label="Categorias">
      {KIND_GROUPS.map((group) => (
        <section key={group.label} className="grid gap-0.5">
          <h2 className="m-0 px-3 pb-1 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-muted">
            {group.label}
          </h2>
          {kinds
            .filter(({ kind }) => group.kinds.includes(kind))
            .map((spec) => (
              <Link
                key={spec.kind}
                to={`/catalogo/${spec.path}${suffix}`}
                aria-current={spec === current ? "page" : undefined}
                className="flex items-center gap-2.5 min-h-10 pointer-coarse:min-h-11 px-3 [font:600_var(--text-md)/1.3_var(--font-sans)] text-text no-underline border border-transparent rounded-md hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:-outline-offset-2 aria-[current=page]:bg-brand-soft aria-[current=page]:border-brand [&_svg]:flex-none [&_svg]:size-4.5 [&_svg]:text-muted"
              >
                <spec.icon aria-hidden="true" />
                {spec.label}
                <span className="ml-auto [font-family:var(--font-stencil)] font-normal text-muted tabular-nums">
                  {counts.get(spec.kind) ?? 0}
                </span>
              </Link>
            ))}
        </section>
      ))}
    </nav>
  );
}
