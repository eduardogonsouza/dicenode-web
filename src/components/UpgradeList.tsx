import { IconBook, IconX, IconPlus } from "@tabler/icons-react";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { elementColor } from "@/utils/ordem/skills";
import type { ItemUpgrade } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget } from "@/types/ordem";
import { UpgradePicker } from "./SheetPickers";
import { SHEET_NOTE, ENTRIES } from "@/components/sheetClasses";

const UPGRADES = [
  "grid min-w-0 gap-2 m-0 pt-2.5 px-3 pb-3 border border-line rounded-md [&_legend]:px-1",
  "[&_legend]:[font:600_var(--text-xs)/1.2_var(--font-sans)]",
].join(" ");

const UPGRADE_ITEM = [
  "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 py-2 pr-1 pl-2.5 bg-bg border border-line",
  "rounded-sm data-curse:border-[color:var(--element,var(--line-strong))]",
  "[&_b]:[font:800_var(--text-md)/1.3_var(--font-sans)] [&_p]:line-clamp-3 [&_p]:mt-0.5",
  "[&_p]:[font:400_var(--text-xs)/1.45_var(--font-sans)] [&_p]:text-muted",
].join(" ");

const UPGRADE_FIELDS = "grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-1.5 max-sm:grid-cols-1";

const UPGRADE_INPUT = [
  "min-w-0 h-9 py-0 px-2 [font:500_var(--text-lg)/1.5_var(--font-sans)] text-text bg-bg border",
  "border-line rounded-md caret-brand",
  "[transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)]",
  "placeholder:text-muted hover:enabled:not-focus-visible:not-[[readonly]]:bg-[#000]",
  "hover:enabled:not-focus-visible:not-[[readonly]]:border-muted",
  "enabled:focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)]",
  "focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:text-(--disabled-text)",
  "disabled:bg-(--disabled-bg) disabled:border-transparent",
].join(" ");

const UPGRADE_ACTIONS = "flex flex-wrap gap-2";

interface UpgradeListProps {
  upgrades: ItemUpgrade[];
  onChange: (upgrades: ItemUpgrade[]) => void;
  targets: readonly UpgradeTarget[];
  catalog: OrdemCatalog | undefined;
}

export function UpgradeList({ upgrades, onChange, targets, catalog }: UpgradeListProps) {
  const [picking, setPicking] = useState(false);
  const taken = new Set(upgrades.flatMap((upgrade) => (upgrade.id ? [upgrade.id] : [])));
  const change = (index: number, patch: Partial<ItemUpgrade>) =>
    onChange(upgrades.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)));
  const remove = (index: number) => onChange(upgrades.filter((_, at) => at !== index));

  return (
    <fieldset className={UPGRADES}>
      <legend>Melhorias</legend>
      {upgrades.length === 0 && (
        <p className={SHEET_NOTE}>Nenhuma. Modificações e maldições do livro mudam o item.</p>
      )}
      {upgrades.length > 0 && (
        <ul className={ENTRIES}>
          {upgrades.map((upgrade, index) => {
            const known = upgrade.id
              ? catalog?.upgrades.find((entry) => entry.id === upgrade.id)
              : null;
            return (
              <li
                className={UPGRADE_ITEM}
                key={upgrade.id ?? `livre-${index}`}
                data-curse={known?.type === "maldicao" || undefined}
                style={
                  known?.element
                    ? ({ "--element": elementColor(known.element) } as CSSProperties)
                    : undefined
                }
              >
                {known ? (
                  <div>
                    <b>{upgrade.name}</b>
                    <p>{upgrade.description}</p>
                  </div>
                ) : (
                  <div className={UPGRADE_FIELDS}>
                    <input
                      className={UPGRADE_INPUT}
                      aria-label={`Nome da melhoria ${index + 1}`}
                      placeholder="Nome"
                      value={upgrade.name}
                      onChange={(event) => change(index, { name: event.currentTarget.value })}
                    />
                    <input
                      className={UPGRADE_INPUT}
                      aria-label={`Efeito da melhoria ${index + 1}`}
                      placeholder="O que ela muda"
                      value={upgrade.description}
                      onChange={(event) =>
                        change(index, { description: event.currentTarget.value })
                      }
                    />
                  </div>
                )}
                <IconButton
                  label={`Remover ${upgrade.name || "melhoria"}`}
                  onClick={() => remove(index)}
                >
                  <IconX aria-hidden="true" />
                </IconButton>
              </li>
            );
          })}
        </ul>
      )}
      <div className={UPGRADE_ACTIONS}>
        {catalog && (
          <Button tone="primary" onClick={() => setPicking(true)}>
            <IconBook aria-hidden="true" />
            Escolher do livro
          </Button>
        )}
        <Button
          tone="secondary"
          onClick={() => onChange([...upgrades, { name: "", description: "" }])}
        >
          <IconPlus aria-hidden="true" />
          Melhoria em branco
        </Button>
      </div>
      {catalog && (
        <UpgradePicker
          open={picking}
          onOpenChange={setPicking}
          catalog={catalog}
          targets={targets}
          taken={taken}
          onPick={(upgrade) => {
            onChange([
              ...upgrades,
              { id: upgrade.id, name: upgrade.name, description: upgrade.description },
            ]);
            setPicking(false);
          }}
        />
      )}
    </fieldset>
  );
}
