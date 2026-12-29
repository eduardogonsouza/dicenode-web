import { IconFilterOff } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment } from "react";
import { FilterGroup } from "@/components/BrowseFilters";
import { PickMany } from "@/components/FormControls";
import { Choice } from "@/components/PaperControls";
import { NumberField } from "@/components/NumberField";
import { TextButton } from "@/components/TextButton";
import { elementColor } from "@/utils/ordem/skills";
import type { Selection } from "@/utils/catalog/facets";
import type { CatalogFacet } from "@/utils/catalog/kinds";
import { COST_LIMITS, type CostChoice } from "@/utils/catalog/powerCost";

interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface CatalogFilterGroup {
  facet: CatalogFacet;
  options: FilterOption[];
}

interface CatalogFiltersProps {
  groups: readonly CatalogFilterGroup[];
  selection: Selection;
  cost: CostChoice | null;
  unit: string;
  active: boolean;
  onToggle: (key: string, value: string) => void;
  onCost: (choice: CostChoice) => void;
  onClear: () => void;
}

const COST_KINDS = [
  { value: "any", label: "Qualquer" },
  { value: "none", label: "Sem custo" },
  { value: "max", label: "Até…" },
] as const;

function Count({ value }: { value: number }) {
  return (
    <span className="inline-flex overflow-hidden align-bottom">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className="inline-block"
          initial={{ y: "-70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "70%", opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function filterDetail(count: number) {
  return count === 0 ? (
    "nenhum"
  ) : (
    <>
      <Count value={count} /> {count === 1 ? "resultado" : "resultados"}
    </>
  );
}

function FilterPicks({
  group,
  chosen,
  onToggle,
}: {
  group: CatalogFilterGroup;
  chosen: readonly string[];
  onToggle: (value: string) => void;
}) {
  return (
    <PickMany
      label={group.facet.label}
      chosen={chosen}
      onToggle={onToggle}
      options={group.options.map((option) => ({
        value: option.value,
        label: option.label,
        detail: filterDetail(option.count),
        muted: option.count === 0,
        color: group.facet.element ? elementColor(option.value) : undefined,
      }))}
    />
  );
}

function CostFilter({
  cost,
  unit,
  onCost,
}: {
  cost: CostChoice;
  unit: string;
  onCost: (choice: CostChoice) => void;
}) {
  const max = cost.kind === "max" ? cost.max : COST_LIMITS.start;
  return (
    <FilterGroup label={`Custo em ${unit}`}>
      <Choice
        label={`Custo em ${unit}`}
        value={cost.kind}
        options={COST_KINDS}
        onChange={(kind) => onCost(kind === "max" ? { kind, max } : { kind })}
      />
      {cost.kind === "max" && (
        <div className="flex items-center gap-2.5 mt-2.5 [font:500_var(--text-md)/1.2_var(--font-sans)] text-muted">
          <NumberField
            aria-label="Custo máximo"
            live
            stepLabel="custo"
            value={max}
            min={COST_LIMITS.min}
            max={COST_LIMITS.max}
            onCommit={(next) => onCost({ kind: "max", max: next })}
          />
          <span>ou menos</span>
        </div>
      )}
    </FilterGroup>
  );
}

export function CatalogFilters({
  groups,
  selection,
  cost,
  unit,
  active,
  onToggle,
  onCost,
  onClear,
}: CatalogFiltersProps) {
  return (
    <section className="grid gap-4.5 text-text" aria-label="Filtros">
      {groups.map((group, index) => {
        const chosen = selection[group.facet.key] ?? [];
        const toggle = (value: string) => onToggle(group.facet.key, value);
        return (
          <Fragment key={group.facet.key}>
            <FilterGroup label={group.facet.label}>
              <FilterPicks group={group} chosen={chosen} onToggle={toggle} />
            </FilterGroup>
            {index === 0 && cost && <CostFilter cost={cost} unit={unit} onCost={onCost} />}
          </Fragment>
        );
      })}
      {active && (
        <TextButton className="justify-self-start" onClick={onClear}>
          <IconFilterOff aria-hidden="true" />
          Limpar filtros
        </TextButton>
      )}
    </section>
  );
}
