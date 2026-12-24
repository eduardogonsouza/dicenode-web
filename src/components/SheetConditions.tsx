import { IconAlertTriangle, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { Card } from "@/components/Card";
import { SmallButton } from "@/components/SmallButton";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { Empty } from "./SheetCards";
import { ConditionPicker } from "./SheetPickers";
import { SheetEntries, SheetEntry } from "./SheetEntry";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import { conditionGroupLabel } from "@/utils/catalog/details";

interface ConditionsProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  max: CharacterVitals | null;
  onVitals: (diff: VitalsDiff) => void;
}

const HURT = "machucado";
const DYING = "morrendo";

function automaticConditions(data: CharacterData, max: CharacterVitals | null): string[] {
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
  const known = catalog.findCondition(id);
  const group = known && conditionGroupLabel(known.group);
  return (
    <SheetEntry
      icon={IconAlertTriangle}
      name={known?.name ?? id}
      detail={[[group, known?.description].filter(Boolean).join(" · "), note]
        .filter(Boolean)
        .join("\n")}
      menu={onRemove && [{ label: "Remover", danger: true, onSelect: onRemove }]}
    />
  );
}

function conditionGroups(data: CharacterData, max: CharacterVitals | null) {
  const derived = automaticConditions(data, max);
  return { derived, chosen: data.conditions.filter((id) => !derived.includes(id)) };
}

function AddCondition({ data, catalog, max, onVitals }: ConditionsProps) {
  const [picking, setPicking] = useState(false);
  const { derived } = conditionGroups(data, max);
  return (
    <>
      <SmallButton onClick={() => setPicking(true)}>
        <IconPlus aria-hidden="true" />
        Pôr condição
      </SmallButton>
      <ConditionPicker
        open={picking}
        onOpenChange={setPicking}
        catalog={catalog}
        taken={new Set([...data.conditions, ...derived])}
        onPick={(condition) => {
          onVitals({ addConditions: [condition.id] });
          setPicking(false);
        }}
      />
    </>
  );
}

function ConditionList({ data, catalog, max, onVitals }: ConditionsProps) {
  const { derived, chosen } = conditionGroups(data, max);
  if (derived.length + chosen.length === 0) return <Empty>Nenhuma condição.</Empty>;
  return (
    <SheetEntries label="Condições em efeito">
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
            onRemove={() => onVitals({ removeConditions: [id] })}
          />
        </li>
      ))}
    </SheetEntries>
  );
}

export function ConditionsEditor(props: ConditionsProps) {
  return (
    <>
      <ConditionList {...props} />
      <div>
        <AddCondition {...props} />
      </div>
    </>
  );
}

export function ConditionsCard(props: ConditionsProps) {
  return (
    <Card label="Condições" meta={<AddCondition {...props} />}>
      <ConditionList {...props} />
    </Card>
  );
}
