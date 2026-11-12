import { IconDice5 } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import { parseDiceExpression } from "@/features/dice/dice";
import type { CharacterData, RitualRef } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog, RitualDef } from "@/types/ordem";
import { CreateDialog } from "./CreateDialog";
import { EntryList } from "./EntryCard";
import { ritualElement } from "./sheet";
import { fromRitual, RITUAL_VARIANTS, toRitual } from "./sheetForms";
import { AddBar, Card, Empty, useAdding } from "./SheetCards";
import { RitualEntry, RitualPicker, ritualOf, type RitualView } from "./SheetPickers";
import styles from "./characters.module.scss";

interface RitualsProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: (data: CharacterData) => void;
  onRoll: (request: RollRequest) => void;
}

const VERSIONS = [
  ["dice", "Normal"],
  ["diceDiscente", "Discente"],
  ["diceTrue", "Verdadeiro"],
] as const;

function viewOf(ritual: RitualRef, catalog: OrdemCatalog): RitualView {
  const known = catalog.findRitual(ritual.id);
  if (known) {
    return ritualOf(known);
  }
  return {
    name: ritual.label,
    element: ritualElement(ritual, catalog),
    circle: ritual.circle ?? null,
    execution: ritual.execution,
    range: ritual.range,
    area: ritual.area,
    target: ritual.target,
    duration: ritual.duration,
    resistance: ritual.resistance,
    description: ritual.description,
  };
}

function DiceButtons({
  ritual,
  onRoll,
}: {
  ritual: RitualRef;
  onRoll: (request: RollRequest) => void;
}) {
  const versions = VERSIONS.flatMap(([key, label]) => {
    const expression = parseDiceExpression(ritual[key] ?? "");
    return expression ? [{ key, label, expression }] : [];
  });
  return versions.map(({ key, label, expression }) => (
    <button
      key={key}
      type="button"
      className={styles.charactersRollCell}
      aria-label={`Rolar ${ritual.label}: ${ritual[key]}${label === "Normal" ? "" : ` ${label.toLowerCase()}`}`}
      onClick={() => onRoll({ ...expression, mode: "sum", label: `${ritual.label} · ${label}` })}
    >
      <IconDice5 aria-hidden="true" />
      {ritual[key]}
      {label !== "Normal" && <small> {label.toLowerCase()}</small>}
    </button>
  ));
}

export function RitualsCard({ data, catalog, onChange, onRoll }: RitualsProps) {
  const adding = useAdding();
  const [editing, setEditing] = useState<number | null>(null);
  const edited = editing === null ? undefined : data.rituals[editing];
  const setRituals = (rituals: RitualRef[]) => onChange({ ...data, rituals });
  const learn = (ritual: RitualDef) => {
    setRituals([...data.rituals, { id: ritual.id, label: ritual.name }]);
    adding.stop();
  };

  return (
    <Card title="Rituais" meta={data.rituals.length || undefined}>
      <AddBar catalogLabel="Ritual do catálogo" createLabel="Criar ritual" onAdd={adding.start} />
      {data.rituals.length === 0 ? (
        <Empty>Nenhum ritual conhecido.</Empty>
      ) : (
        <EntryList label="Rituais conhecidos">
          {data.rituals.map((ritual, index) => {
            const known = catalog.findRitual(ritual.id);
            return (
              <li key={ritual.id}>
                <RitualEntry
                  ritual={viewOf(ritual, catalog)}
                  quick={<DiceButtons ritual={ritual} onRoll={onRoll} />}
                  actions={
                    <>
                      {!known && (
                        <Button tone="outline" onClick={() => setEditing(index)}>
                          Editar
                        </Button>
                      )}
                      <Button
                        tone="outline"
                        aria-label={`Esquecer ${ritual.label}`}
                        onClick={() => setRituals(data.rituals.filter((_, at) => at !== index))}
                      >
                        Esquecer
                      </Button>
                    </>
                  }
                />
              </li>
            );
          })}
        </EntryList>
      )}
      <RitualPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={learn} />
      <CreateDialog
        {...adding.control("create")}
        title="Criar ritual"
        variants={RITUAL_VARIANTS}
        onCreate={(values) => setRituals([...data.rituals, toRitual(values)])}
      />
      <CreateDialog
        open={edited !== undefined}
        onOpenChange={(open) => !open && setEditing(null)}
        title="Editar ritual"
        submitLabel="Salvar"
        variants={RITUAL_VARIANTS}
        values={edited && fromRitual(edited, ritualElement(edited, catalog))}
        onCreate={(values) =>
          setRituals(
            data.rituals.map((ritual, at) =>
              at === editing ? toRitual(values, ritual.id) : ritual,
            ),
          )
        }
      />
    </Card>
  );
}
