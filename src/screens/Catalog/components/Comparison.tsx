import { IconArrowLeft, IconArrowsExchange, IconEqualNot } from "@tabler/icons-react";
import { Fragment, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { compareFacts, type CatalogFact } from "@/utils/catalog/facts";
import type { CatalogEntry } from "@/types/ordem";

interface ComparisonProps {
  first: CatalogEntry;
  second: CatalogEntry;
  factsOf: (entry: CatalogEntry) => readonly CatalogFact[];
  readingOf: (entry: CatalogEntry) => ReactNode;
  onSwap: () => void;
  onLeave: () => void;
}

export function Comparison({
  first,
  second,
  factsOf,
  readingOf,
  onSwap,
  onLeave,
}: ComparisonProps) {
  const rows = compareFacts(factsOf(first), factsOf(second));
  return (
    <section className="grid content-start gap-4 min-w-0" aria-label="Comparação">
      <div className="flex flex-wrap gap-2 max-md:[&>button]:flex-auto">
        <Button tone="secondary" onClick={onLeave}>
          <IconArrowLeft aria-hidden="true" />
          Sair da comparação
        </Button>
        <Button tone="secondary" onClick={onSwap}>
          <IconArrowsExchange aria-hidden="true" />
          Trocar o segundo
        </Button>
      </div>
      {rows.length > 0 && (
        <table className="w-full table-fixed [border-collapse:collapse] text-text bg-surface rounded-lg [font:500_var(--text-md)/1.4_var(--font-sans)] wrap-anywhere [&_th]:p-2.5 [&_td]:p-2.5 [&_th]:text-left [&_td]:text-left [&_th]:align-baseline [&_td]:align-baseline [&_tr]:[border-bottom:1px_solid_var(--line)] [&_tbody_tr:last-child]:[border-bottom:0] [&_thead_th]:font-extrabold [&_tbody_th]:[font:600_var(--text-xs)/1.4_var(--font-sans)] [&_tbody_th]:text-muted [&_tr[data-differs]_td]:font-extrabold">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Característica</span>
              </th>
              <th scope="col">{first.name}</th>
              <th scope="col">{second.name}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} data-differs={row.differs || undefined}>
                <th scope="row">
                  {row.label}
                  {row.differs && (
                    <span className="flex items-center gap-1 mt-1 [font:600_var(--text-xs)/1.3_var(--font-sans)] text-text [&_svg]:size-3.5 [&_svg]:flex-none">
                      <IconEqualNot aria-hidden="true" />
                      Muda
                    </span>
                  )}
                </th>
                <td>{row.first}</td>
                <td>{row.second}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div
        className={
          rows.length > 0
            ? `grid grid-cols-1 gap-4 md:grid-cols-2 [&>article]:min-w-0 [&_[data-catalog-reading]_dl]:hidden`
            : "grid grid-cols-1 gap-4 md:grid-cols-2 [&>article]:min-w-0"
        }
      >
        {[first, second].map((entry, side) => (
          <Fragment key={`${side}-${entry.id}`}>{readingOf(entry)}</Fragment>
        ))}
      </div>
    </section>
  );
}
