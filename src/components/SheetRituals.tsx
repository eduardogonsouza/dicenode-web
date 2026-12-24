import { IconDice5 } from "@tabler/icons-react";
import { useState } from "react";
import { Card } from "@/components/Card";
import { ignoredDiceNote, parseDiceExpression } from "@/utils/dice/dice";
import type { CharacterData, RitualRef } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog, RitualDef } from "@/types/ordem";
import type { CreatedValues } from "@/types/character";
import { CreateForm } from "./CreateForm";
import { EntryList } from "./EntryCard";
import { pickedRef, ritualElement } from "@/utils/characters/sheet";
import {
  castRitual,
  effortLimit,
  ritualDifficulty,
  ritualVersions,
  type ResourceUse,
  type RitualVersion,
} from "@/utils/characters/spending";
import { CastRitual } from "./CastRitual";
import { UseCell } from "./UseCell";
import {
  CATALOG_RITUAL_VARIANTS,
  fromRitual,
  RITUAL_VARIANTS,
  toRitual,
} from "@/utils/characters/sheetForms";
import {
  AddBar,
  Empty,
  removeWithUndo,
  useAdding,
  type EntryLens,
  type SheetUpdate,
} from "./SheetCards";
import { RitualEntry, RitualPicker, ritualOf, type RitualView } from "./SheetPickers";
import { ROLL_CELL } from "@/components/sheetClasses";

interface RitualsProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
  onRoll: (request: RollRequest) => void;
  onUse: (use: ResourceUse) => void;
}

const VERSIONS = [
  ["dice", "Normal"],
  ["diceDiscente", "Discente"],
  ["diceTrue", "Verdadeiro"],
] as const;

const RITUALS: EntryLens<RitualRef> = {
  read: (data) => data.rituals,
  write: (data, rituals) => ({ ...data, rituals }),
};

const filled = <T extends object>(entry: T) =>
  Object.fromEntries(
    Object.entries(entry).filter(
      ([, value]) => value !== undefined && value !== null && value !== "",
    ),
  ) as Partial<T>;

function catalogRef(known: RitualDef, id: string): RitualRef {
  const view = ritualOf(known);
  return {
    id,
    label: view.name,
    ...filled({
      circle: view.circle ?? undefined,
      execution: view.execution,
      range: view.range,
      target: view.target,
      duration: view.duration,
      resistance: view.resistance,
      description: view.description,
    }),
  };
}

function overridesOf(saved: RitualRef, base: RitualRef): RitualRef {
  const changed = Object.entries(saved).filter(
    ([key, value]) => value !== base[key as keyof RitualRef],
  );
  return { ...Object.fromEntries(changed), id: base.id, label: saved.label };
}

function ownView(ritual: RitualRef, catalog: OrdemCatalog): RitualView {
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
    imageAssetId: ritual.imageAssetId,
  };
}

function viewOf(ritual: RitualRef, catalog: OrdemCatalog): RitualView {
  const known = catalog.findRitual(ritual.id);
  const own = ownView(ritual, catalog);
  return known ? { ...ritualOf(known), ...filled(own) } : own;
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
  return versions.map(({ key, label, expression }) => {
    const caption = versions.length === 1 ? "Dados" : label;
    return (
      <button
        key={key}
        type="button"
        className={ROLL_CELL}
        aria-label={`${caption} ${ritual[key]} de ${ritual.label}`}
        onClick={() =>
          onRoll({
            ...expression,
            mode: "sum",
            label: `${ritual.label} · ${label}${ignoredDiceNote(ritual[key] ?? "")}`,
          })
        }
      >
        <small>{caption}</small>{" "}
        <span>
          <IconDice5 aria-hidden="true" />
          {ritual[key]}
        </span>
      </button>
    );
  });
}

export function RitualsCard({ data, catalog, onChange, onRoll, onUse }: RitualsProps) {
  const adding = useAdding();
  const [editing, setEditing] = useState<number | null>(null);
  const [castingId, setCastingId] = useState<string | null>(null);
  const casting = data.rituals.find((ritual) => ritual.id === castingId);
  const difficulty = ritualDifficulty(data, catalog);
  const resistanceOf = (ritual: RitualRef) => viewOf(ritual, catalog).resistance;
  const cast = (ritual: RitualRef, version: RitualVersion) => {
    onUse(castRitual(ritual.label, resistanceOf(ritual), version, difficulty));
    setCastingId(null);
  };
  const edited = editing === null ? undefined : data.rituals[editing];
  const editedKnown = catalog.findRitual(edited?.id);
  const editedBase = edited && editedKnown ? catalogRef(editedKnown, edited.id) : undefined;
  const save = (ritual: RitualRef, values: CreatedValues) => {
    const saved = toRitual(values, ritual.id);
    return editedBase ? overridesOf({ ...saved, id: ritual.id }, editedBase) : saved;
  };
  const setRituals = (rituals: RitualRef[]) => onChange({ ...data, rituals });
  const learn = (ritual: RitualDef) => {
    setRituals([...data.rituals, pickedRef(ritual)]);
    adding.stop();
  };
  const castCell = (ritual: RitualRef) => {
    const versions = ritualVersions(ritual, catalog);
    const [normal] = versions;
    return (
      normal && (
        <UseCell
          data={data}
          verb="Conjurar"
          subject={ritual.label}
          cost={normal.cost}
          hasMore={versions.length > 1}
          value={`DT ${difficulty}`}
          onUse={() => (versions.length > 1 ? setCastingId(ritual.id) : cast(ritual, normal))}
        />
      )
    );
  };
  const editor = casting ? (
    <CastRitual
      data={data}
      name={casting.label}
      resistance={resistanceOf(casting)}
      versions={ritualVersions(casting, catalog)}
      difficulty={difficulty}
      limit={effortLimit(data, catalog)}
      onCast={(version) => cast(casting, version)}
      onClose={() => setCastingId(null)}
    />
  ) : adding.creating ? (
    <CreateForm
      title="Criar ritual"
      variants={RITUAL_VARIANTS}
      onClose={adding.stop}
      onSave={(values) => setRituals([...data.rituals, toRitual(values)])}
    />
  ) : (
    edited && (
      <CreateForm
        title="Editar ritual"
        variants={editedBase ? CATALOG_RITUAL_VARIANTS : RITUAL_VARIANTS}
        values={fromRitual({ ...editedBase, ...edited }, ritualElement(edited, catalog))}
        onClose={() => setEditing(null)}
        onSave={(values) =>
          setRituals(
            data.rituals.map((ritual, at) => (at === editing ? save(ritual, values) : ritual)),
          )
        }
      />
    )
  );
  return (
    <Card label="Rituais" meta={data.rituals.length || undefined} editor={editor}>
      <AddBar catalogLabel="Ritual do livro" createLabel="Criar ritual" onAdd={adding.start} />
      {data.rituals.length === 0 ? (
        <Empty>Nenhum ritual conhecido.</Empty>
      ) : (
        <EntryList label="Rituais conhecidos">
          {data.rituals.map((ritual, index) => (
            <li key={ritual.id}>
              <RitualEntry
                ritual={viewOf(ritual, catalog)}
                quick={
                  <>
                    {castCell(ritual)}
                    <DiceButtons ritual={ritual} onRoll={onRoll} />
                  </>
                }
                onEdit={() => setEditing(index)}
                onRemove={() => removeWithUndo(onChange, RITUALS, index, ritual.label)}
              />
            </li>
          ))}
        </EntryList>
      )}
      <RitualPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={learn} />
    </Card>
  );
}
