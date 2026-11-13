import { IconFilterOff } from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, type CSSProperties } from "react";
import { Stepper } from "@/components/Stepper";
import { TextButton } from "@/components/TextButton";
import { elementColor } from "@/features/ordem/skills";
import type { Selection } from "./facets";
import type { CatalogFacet } from "./kinds";
import { COST_LIMITS, type CostChoice } from "./powerCost";
import styles from "./catalog.module.scss";

export interface FilterOption {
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
  active: boolean;
  onToggle: (key: string, value: string) => void;
  onCost: (choice: CostChoice) => void;
  onClear: () => void;
}

const COST_KINDS = [
  ["any", "Qualquer"],
  ["none", "Sem custo"],
  ["max", "Até…"],
] as const;

function Count({ value }: { value: number }) {
  return (
    <span className={styles.catalogCount}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className={styles.catalogCountDigit}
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

function Chips({
  group,
  chosen,
  onToggle,
}: {
  group: FilterGroup;
  chosen: readonly string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className={styles.catalogChips}>
      {group.options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={styles.catalogChip}
          aria-pressed={chosen.includes(option.value)}
          data-empty={option.count === 0 || undefined}
          onClick={() => onToggle(option.value)}
        >
          {option.label}
          <Count value={option.count} />
        </button>
      ))}
    </div>
  );
}

function Checks({
  group,
  chosen,
  onToggle,
}: {
  group: FilterGroup;
  chosen: readonly string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div className={styles.catalogOptions}>
      {group.options.map((option) => (
        <label
          key={option.value}
          className={styles.catalogOption}
          data-empty={option.count === 0 || undefined}
        >
          <input
            type="checkbox"
            checked={chosen.includes(option.value)}
            onChange={() => onToggle(option.value)}
          />
          {group.facet.element && (
            <span
              className={styles.catalogDot}
              style={{ "--element": elementColor(option.value) } as CSSProperties}
              aria-hidden="true"
            />
          )}
          <span className={styles.catalogOptionLabel}>{option.label}</span>
          <Count value={option.count} />
        </label>
      ))}
    </div>
  );
}

function CostFilter({ cost, onCost }: { cost: CostChoice; onCost: (choice: CostChoice) => void }) {
  const max = cost.kind === "max" ? cost.max : COST_LIMITS.start;
  return (
    <fieldset className={styles.catalogFilterGroup}>
      <legend>Custo em PE ou PD</legend>
      <div className={styles.catalogChips}>
        {COST_KINDS.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            className={styles.catalogChip}
            aria-pressed={cost.kind === kind}
            onClick={() => onCost(kind === "max" ? { kind, max } : { kind })}
          >
            {label}
          </button>
        ))}
      </div>
      {cost.kind === "max" && (
        <div className={styles.catalogCostLimit}>
          <Stepper
            label="custo"
            onLower={() => onCost({ kind: "max", max: max - 1 })}
            onRaise={() => onCost({ kind: "max", max: max + 1 })}
            canLower={max > COST_LIMITS.min}
            canRaise={max < COST_LIMITS.max}
          >
            <output className={styles.catalogCostValue} aria-live="polite">
              {max}
            </output>
          </Stepper>
          <span>PE ou menos</span>
        </div>
      )}
    </fieldset>
  );
}

export function CatalogFilters({
  groups,
  selection,
  cost,
  active,
  onToggle,
  onCost,
  onClear,
}: CatalogFiltersProps) {
  return (
    <section className={styles.catalogFilters} aria-label="Filtros">
      {groups.map((group, index) => {
        const chosen = selection[group.facet.key] ?? [];
        const toggle = (value: string) => onToggle(group.facet.key, value);
        return (
          <Fragment key={group.facet.key}>
            <fieldset className={styles.catalogFilterGroup}>
              <legend>{group.facet.label}</legend>
              {group.facet.chips ? (
                <Chips group={group} chosen={chosen} onToggle={toggle} />
              ) : (
                <Checks group={group} chosen={chosen} onToggle={toggle} />
              )}
            </fieldset>
            {index === 0 && cost && <CostFilter cost={cost} onCost={onCost} />}
          </Fragment>
        );
      })}
      {active && (
        <TextButton className={styles.catalogClear} onClick={onClear}>
          <IconFilterOff aria-hidden="true" />
          Limpar filtros
        </TextButton>
      )}
    </section>
  );
}
