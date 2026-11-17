import { IconFilterOff } from "@tabler/icons-react";
import { PickMany } from "@/components/FormControls";
import { Choice } from "@/components/PaperControls";
import { TextButton } from "@/components/TextButton";
import { plural } from "@/utils/format";
import type { Selection } from "@/utils/catalog/facets";
import type { BrowseGroup, BrowseOrderOption } from "@/types/browse";
import styles from "@/styles/browse.module.scss";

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
    <section className={styles.browseFilters} aria-label="Filtros">
      <fieldset className={styles.browseFilterGroup}>
        <legend>Ordenar por</legend>
        <Choice label="Ordenar por" value={order} options={orders} onChange={onOrder} />
      </fieldset>
      {groups.map((group) => (
        <fieldset key={group.key} className={styles.browseFilterGroup}>
          <legend>{group.label}</legend>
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
        <TextButton className={styles.browseClear} onClick={onClear}>
          <IconFilterOff aria-hidden="true" />
          Limpar filtros
        </TextButton>
      )}
    </section>
  );
}
