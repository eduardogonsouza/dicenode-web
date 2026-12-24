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
}

export function BrowseFilters<O extends string>({
  groups,
  selection,
  order,
  orders,
  onOrder,
  onToggle,
  onClear,
}: BrowseFiltersProps<O>) {
  const active = Object.values(selection).some((values) => values.length > 0);
  return (
    <section className="grid gap-[18px]" aria-label="Filtros">
      <fieldset className="min-w-0 m-0 p-0 border-0 [&>div]:clear-both">
        <FilterLegend>Ordenar por</FilterLegend>
        <Choice label="Ordenar por" value={order} options={orders} onChange={onOrder} />
      </fieldset>
      {groups.map((group) => (
        <fieldset key={group.key} className="min-w-0 m-0 p-0 border-0 [&>div]:clear-both">
          <FilterLegend>{group.label}</FilterLegend>
          <PickMany
            label={group.label}
            chosen={selection[group.key] ?? []}
            onToggle={(value) => onToggle(group.key, value)}
            options={group.options.map((option) => ({
              value: option.value,
              label: option.label,
              color: option.color,
              muted: option.count === 0,
              detail:
                option.count === 0 ? "nenhum" : plural(option.count, "resultado", "resultados"),
            }))}
          />
        </fieldset>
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

function FilterLegend({ children }: { children: ReactNode }) {
  return (
    <legend className="float-left w-full mb-2 pt-2.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted [border-top:1px_solid_var(--line-strong)]">
      {children}
    </legend>
  );
}
