import { IconBook, IconX, IconPlus } from "@tabler/icons-react";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { elementColor } from "@/utils/ordem/skills";
import field from "@/styles/components.module.scss";
import type { ItemUpgrade } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget } from "@/types/ordem";
import { UpgradePicker } from "./SheetPickers";
import styles from "@/styles/characters.module.scss";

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
    <fieldset className={styles.traitsUpgrades}>
      <legend>Melhorias</legend>
      {upgrades.length === 0 && (
        <p className={styles.traitsNote}>
          Nenhuma. Modificações e maldições do livro mudam o item.
        </p>
      )}
      {upgrades.length > 0 && (
        <ul className={styles.traitsUpgradeList}>
          {upgrades.map((upgrade, index) => {
            const known = upgrade.id
              ? catalog?.upgrades.find((entry) => entry.id === upgrade.id)
              : null;
            return (
              <li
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
                  <div className={`${styles.traitsUpgradeFields} max-sm:grid-cols-1`}>
                    <input
                      className={field.fieldBase}
                      aria-label={`Nome da melhoria ${index + 1}`}
                      placeholder="Nome"
                      value={upgrade.name}
                      onChange={(event) => change(index, { name: event.currentTarget.value })}
                    />
                    <input
                      className={field.fieldBase}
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
      <div className={styles.traitsUpgradeActions}>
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
