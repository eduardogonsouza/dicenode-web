import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Button } from "@/components/Button";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { ConditionDef, OrdemCatalog } from "@/types/ordem";
import { EntryCard, EntryList } from "./EntryCard";
import { Card, Empty } from "./SheetCards";
import { ConditionEntry, ConditionPicker } from "./SheetPickers";
import styles from "./characters.module.scss";

interface ConditionsProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  max: CharacterVitals | null;
  onChange: (data: CharacterData) => void;
}

const HURT = "machucado";
const DYING = "morrendo";

function automatic(data: CharacterData, max: CharacterVitals | null): string[] {
  if (!max || max.pv === 0) {
    return [];
  }
  if (data.vitals.pv === 0) {
    return [DYING];
  }
  return data.vitals.pv <= max.pv / 2 ? [HURT] : [];
}

function Condition({
  id,
  catalog,
  note,
  onRemove,
}: {
  id: string;
  catalog: OrdemCatalog;
  note?: string;
  onRemove?: () => void;
}) {
  const known: ConditionDef | null = catalog.findCondition(id);
  const remove = onRemove && (
    <Button tone="outline" aria-label={`Tirar ${known?.name ?? id}`} onClick={onRemove}>
      Tirar
    </Button>
  );
  return known ? (
    <ConditionEntry condition={known} actions={remove ?? <small>{note}</small>} />
  ) : (
    <EntryCard kind="condicao" name={id} summary={note} actions={remove} />
  );
}

export function ConditionsCard({ data, catalog, max, onChange }: ConditionsProps) {
  const [picking, setPicking] = useState(false);
  const derived = automatic(data, max);
  const chosen = data.conditions.filter((id) => !derived.includes(id));
  const setConditions = (conditions: string[]) => onChange({ ...data, conditions });
  const total = derived.length + chosen.length;

  return (
    <Card title="Condições" meta={total || undefined}>
      {total === 0 ? (
        <Empty>Nenhuma condição.</Empty>
      ) : (
        <EntryList label="Condições em efeito">
          {derived.map((id) => (
            <li key={id}>
              <Condition id={id} catalog={catalog} note="Automática: vem dos PV." />
            </li>
          ))}
          {chosen.map((id) => (
            <li key={id}>
              <Condition
                id={id}
                catalog={catalog}
                onRemove={() => setConditions(data.conditions.filter((entry) => entry !== id))}
              />
            </li>
          ))}
        </EntryList>
      )}
      <div className={styles.charactersCardFootActions}>
        <Button tone="outline" onClick={() => setPicking(true)}>
          <IconPlus aria-hidden="true" />
          Adicionar condição
        </Button>
      </div>
      <ConditionPicker
        open={picking}
        onOpenChange={setPicking}
        catalog={catalog}
        taken={new Set([...data.conditions, ...derived])}
        onPick={(condition) => {
          setConditions([...data.conditions, condition.id]);
          setPicking(false);
        }}
      />
    </Card>
  );
}
