import { IconFilterOff } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment } from "react";
import { PickMany } from "@/components/FormControls";
import { Choice } from "@/components/PaperControls";
import { NumberField } from "@/components/NumberField";
import { TextButton } from "@/components/TextButton";
import { elementColor } from "@/utils/ordem/skills";
import type { Selection } from "@/utils/catalog/facets";
import type { CatalogFacet } from "@/utils/catalog/kinds";
import { COST_LIMITS, type CostChoice } from "@/utils/catalog/powerCost";

const CATALOG_COUNT = "inline-flex overflow-hidden align-bottom";

const CATALOG_COUNT_DIGIT = "inline-block";

const CATALOG_FILTER_GROUP = [
  "min-w-0 m-0 p-0 border-0 [&_legend]:[float:left] [&_legend]:w-full [&_legend]:mb-2 [&_legend]:pt-2.5",
  "[&_legend]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_legend]:text-muted",
  "[&_legend]:[border-top:1px_solid_var(--line-strong)] [&>div]:[clear:both]",
].join(" ");

const CATALOG_COST_LIMIT =
  "flex items-center gap-2.5 mt-2.5 [font:500_var(--text-md)/1.2_var(--font-sans)] text-muted";

const CATALOG_FILTERS = "grid gap-4.5 text-text";

const CATALOG_CLEAR = "justify-self-start";

interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface FilterGroup {
  facet: CatalogFacet;
  options: FilterOption[];
}

interface CatalogFiltersProps {
  groups: readonly FilterGroup[];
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
    <span className={CATALOG_COUNT}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className={CATALOG_COUNT_DIGIT}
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
  group: FilterGroup;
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
    <fieldset className={CATALOG_FILTER_GROUP}>
      <legend>Custo em {unit}</legend>
      <Choice
        label={`Custo em ${unit}`}
        value={cost.kind}
        options={COST_KINDS}
        onChange={(kind) => onCost(kind === "max" ? { kind, max } : { kind })}
      />
      {cost.kind === "max" && (
        <div className={CATALOG_COST_LIMIT}>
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
    </fieldset>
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
    <section className={CATALOG_FILTERS} aria-label="Filtros">
      {groups.map((group, index) => {
        const chosen = selection[group.facet.key] ?? [];
        const toggle = (value: string) => onToggle(group.facet.key, value);
        return (
          <Fragment key={group.facet.key}>
            <fieldset className={CATALOG_FILTER_GROUP}>
              <legend>{group.facet.label}</legend>
              <FilterPicks group={group} chosen={chosen} onToggle={toggle} />
            </fieldset>
            {index === 0 && cost && <CostFilter cost={cost} unit={unit} onCost={onCost} />}
          </Fragment>
        );
      })}
      {active && (
        <TextButton className={CATALOG_CLEAR} onClick={onClear}>
          <IconFilterOff aria-hidden="true" />
          Limpar filtros
        </TextButton>
      )}
    </section>
  );
}
