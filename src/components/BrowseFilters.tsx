import { IconFilterOff } from "@tabler/icons-react";
import { PickMany } from "@/components/FormControls";
import { Choice } from "@/components/PaperControls";
import { TextButton } from "@/components/TextButton";
import { plural } from "@/utils/format";
import type { Selection } from "@/utils/catalog/facets";
import type { BrowseGroup, BrowseOrderOption } from "@/types/browse";
import type { ReactNode } from "react";

interface BrowseFiltersProps<O extends string> {
  groups: readonly BrowseGroup[];
  selection: Selection;
  order: O;
  orders: readonly BrowseOrderOption<O>[];
  onOrder: (order: O) => void;
  onToggle: (key: string, value: string) => void;
  onClear: () => void;
  extras?: Readonly<Record<string, ReactNode>>;
}

export function BrowseFilters<O extends string>({
  groups,
  selection,
  order,
  orders,
  onOrder,
  onToggle,
  onClear,
  extras = {},
}: BrowseFiltersProps<O>) {
  const active = Object.values(selection).some((values) => values.length > 0);
  const filled = groups.filter(({ key, options }) => options.length > 0 || extras[key]);
  return (
    <section className="grid gap-[18px]" aria-label="Filtros">
      <FilterGroup label="Ordenar por">
        <Choice label="Ordenar por" value={order} options={orders} onChange={onOrder} />
      </FilterGroup>
      {filled.map((group) => (
        <FilterGroup key={group.key} label={group.label}>
          {extras[group.key]}
          {group.options.length > 0 && (
            <PickMany
              label={group.label}
              chosen={selection[group.key] ?? []}
              onToggle={(value) => onToggle(group.key, value)}
              options={group.options.map((option) => ({
                value: option.value,
                label: option.label,
                element: option.element,
                muted: option.count === 0,
                detail:
                  option.count === 0 ? "nenhum" : plural(option.count, "resultado", "resultados"),
              }))}
            />
          )}
        </FilterGroup>
      ))}
      {active && (
        <TextButton className="justify-self-start" onClick={onClear}>
          <IconFilterOff aria-hidden="true" />
          Limpar filtros
        </TextButton>
      )}
    </section>
  );
}

export function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 m-0 p-0 border-0 [&>div]:clear-both [&>div+div]:mt-2.5">
      <legend className="float-left w-full mb-2 pt-2.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted [border-top:1px_solid_var(--line-strong)] [section:first-child>:first-child>&]:pt-2 [section:first-child>:first-child>&]:border-t-0 max-md:[section>:first-child>&]:pt-2 max-md:[section>:first-child>&]:border-t-0">
        {label}
      </legend>
      {children}
    </fieldset>
  );
}
