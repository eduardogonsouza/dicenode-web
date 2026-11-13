import { IconBook, IconX, IconPlus } from "@tabler/icons-react";
import { useState, type CSSProperties } from "react";
import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { elementColor } from "@/features/ordem/skills";
import field from "@/components/components.module.scss";
import type { ItemUpgrade } from "@/types/character";
import type { OrdemCatalog, UpgradeTarget } from "@/types/ordem";
import { UpgradePicker } from "./SheetPickers";
import styles from "./characters.module.scss";

interface UpgradeListProps {
  name: string;
  initial: ItemUpgrade[];
  targets: readonly UpgradeTarget[];
  catalog: OrdemCatalog | undefined;
}

export function UpgradeList({ name, initial, targets, catalog }: UpgradeListProps) {
  const [upgrades, setUpgrades] = useState(initial);
  const [picking, setPicking] = useState(false);
  const taken = new Set(upgrades.flatMap((upgrade) => (upgrade.id ? [upgrade.id] : [])));
  const change = (index: number, patch: Partial<ItemUpgrade>) =>
    setUpgrades(upgrades.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)));
  const remove = (index: number) => setUpgrades(upgrades.filter((_, at) => at !== index));

  return (
    <fieldset className={styles.traitsUpgrades}>
      <legend>Melhorias</legend>
      <input type="hidden" name={name} value={JSON.stringify(upgrades)} />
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
                  <div className={styles.traitsUpgradeFields}>
                    <input
                      className={field.fieldPaperField}
                      aria-label={`Nome da melhoria ${index + 1}`}
                      placeholder="Nome"
                      value={upgrade.name}
                      onChange={(event) => change(index, { name: event.currentTarget.value })}
                    />
                    <input
                      className={field.fieldPaperField}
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
          <Button tone="ink" onClick={() => setPicking(true)}>
            <IconBook aria-hidden="true" />
            Escolher do livro
          </Button>
        )}
        <Button
          tone="outline"
          onClick={() => setUpgrades([...upgrades, { name: "", description: "" }])}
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
            setUpgrades([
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
