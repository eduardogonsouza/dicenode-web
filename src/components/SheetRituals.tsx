import { useState } from "react";
import { Card } from "@/components/Card";
import { ElementMark } from "@/components/ElementMark";
import { EffortLeft, MagicCard, MagicList, SpendFoot } from "@/components/MagicCard";
import type { MenuOption } from "@/components/OptionsMenu";
import { RichValue } from "@/components/RichValue";
import { RitualBackdrop } from "@/components/RitualBackdrop";
import { RitualSymbol } from "@/components/RitualSymbol";
import { RitualVersions } from "@/components/RichText";
import { circleLabel } from "@/utils/catalog/details";
import { elementLabel } from "@/utils/ordem/skills";
import { ignoredDiceNote, parseDiceExpression } from "@/utils/dice/dice";
import type { CharacterData, RitualRef } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog, RitualDef } from "@/types/ordem";
import type { CreatedValues } from "@/types/character";
import { CreateForm } from "./CreateForm";
import { ritualElement } from "@/utils/characters/sheet";
import { withRitual } from "@/utils/catalog/give";
import {
  castRitual,
  effortLeft,
  effortUnit,
  inEffortUnit,
  plainUse,
  ritualDifficulty,
  ritualTurnLimit,
  ritualVersions,
  type ResourceUse,
  type RitualVersion,
} from "@/utils/characters/spending";
import { weaponEffect } from "@/utils/characters/weaponBoost";
import { CastRitual } from "./CastRitual";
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
import { RitualPicker, ritualOf, type RitualView } from "./SheetPickers";
import { WeaponBoostForm, type PendingBoost } from "./WeaponBoostForm";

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
      symbol: view.symbol,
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
    symbol: ritual.symbol,
  };
}

function viewOf(ritual: RitualRef, catalog: OrdemCatalog): RitualView {
  const known = catalog.findRitual(ritual.id);
  const own = ownView(ritual, catalog);
  return known ? { ...ritualOf(known), ...filled(own) } : own;
}

function diceOptions(ritual: RitualRef, onRoll: (request: RollRequest) => void): MenuOption[] {
  return VERSIONS.flatMap(([key, label]) => {
    const dice = ritual[key] ?? "";
    const expression = parseDiceExpression(dice);
    return expression
      ? [
          {
            label: `Rolar ${dice} (${label})`,
            onSelect: () =>
              onRoll({
                ...expression,
                mode: "sum",
                label: `${ritual.label} · ${label}${ignoredDiceNote(dice)}`,
              }),
          },
        ]
      : [];
  });
}

function RitualDetail({ element, circle, tag }: RitualView) {
  return (
    <>
      {element && <ElementMark element={element} className="size-4 translate-y-[2.5px]" />}
      {[
        element && elementLabel(element),
        circle && circleLabel(circle).replace(" ", "\u00a0"),
        tag && "da campanha",
      ]
        .filter(Boolean)
        .join(" · ") || "Ritual"}
    </>
  );
}

function RitualText({ data, ritual }: { data: CharacterData; ritual: RitualView }) {
  const versions = ritual.versions ?? [];
  return (
    <>
      {ritual.description && <RichValue value={inEffortUnit(data, ritual.description)} />}
      {versions.length > 0 && (
        <RitualVersions lines={versions.map((line) => inEffortUnit(data, line))} />
      )}
    </>
  );
}

export function RitualsCard({ data, catalog, onChange, onRoll, onUse }: RitualsProps) {
  const adding = useAdding();
  const [editing, setEditing] = useState<number | null>(null);
  const [castingId, setCastingId] = useState<string | null>(null);
  const [boosting, setBoosting] = useState<PendingBoost | null>(null);
  const armed = data.attacks.length > 0;
  const casting = data.rituals.find((ritual) => ritual.id === castingId);
  const difficulty = ritualDifficulty(data, catalog);
  const resistanceOf = (ritual: RitualRef) => viewOf(ritual, catalog).resistance;
  const effectOf = (ritual: RitualRef, version?: string) =>
    weaponEffect(viewOf(ritual, catalog).description ?? "", version);
  const cast = (ritual: RitualRef, version: RitualVersion) => {
    const use = castRitual(ritual.label, resistanceOf(ritual), version, difficulty);
    const effect = armed ? effectOf(ritual, version.text) : null;
    if (effect) {
      setBoosting({ use, effect });
    } else {
      onUse(use);
    }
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
    onChange(withRitual(data, ritual));
    adding.stop();
  };
  const castFoot = (ritual: RitualRef) => {
    const versions = ritualVersions(ritual, catalog);
    const [normal] = versions;
    return (
      normal && (
        <SpendFoot
          cost={normal.cost}
          unit={effortUnit(data)}
          available={effortLeft(data)}
          verb="Conjurar"
          onSpend={() => (versions.length > 1 ? setCastingId(ritual.id) : cast(ritual, normal))}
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
      limit={ritualTurnLimit(data, catalog)}
      onCast={(version) => cast(casting, version)}
      onClose={() => setCastingId(null)}
    />
  ) : boosting ? (
    <WeaponBoostForm
      data={data}
      pending={boosting}
      onUse={onUse}
      onClose={() => setBoosting(null)}
    />
  ) : adding.creating ? (
    <CreateForm
      title="Criar ritual"
      catalog={catalog}
      variants={RITUAL_VARIANTS}
      onClose={adding.stop}
      onSave={(values) => setRituals([...data.rituals, toRitual(values)])}
    />
  ) : (
    edited && (
      <CreateForm
        title="Editar ritual"
        catalog={catalog}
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
    <Card label="Rituais" meta={<EffortLeft data={data} />} editor={editor}>
      <AddBar catalogLabel="Ritual do livro" createLabel="Criar ritual" onAdd={adding.start} />
      {data.rituals.length === 0 ? (
        <Empty>Nenhum ritual conhecido.</Empty>
      ) : (
        <MagicList label="Rituais conhecidos">
          {data.rituals.map((ritual, index) => {
            const view = viewOf(ritual, catalog);
            return (
              <li key={ritual.id}>
                <MagicCard
                  name={view.name}
                  detail={<RitualDetail {...view} />}
                  text={
                    (view.description || view.versions?.length) && (
                      <RitualText data={data} ritual={view} />
                    )
                  }
                  facts={[
                    ["Execução", view.execution],
                    ["Alcance", view.range],
                    ["Duração", view.duration],
                    ["Alvo", view.target],
                    ["Área", view.area],
                    ["DT do ritual", String(difficulty)],
                    ["Resistência", view.resistance],
                  ]}
                  image={view.imageAssetId}
                  element={view.element}
                  backdrop={
                    view.element && (
                      <RitualBackdrop
                        name={view.name}
                        element={view.element}
                        symbol={view.symbol}
                      />
                    )
                  }
                  symbol={
                    <RitualSymbol
                      name={view.name}
                      element={view.element}
                      symbol={view.symbol}
                      image={view.imageAssetId}
                      className="size-14 max-xs:size-[clamp(32px,20vw-30px,48px)] mr-1"
                    />
                  }
                  menu={[
                    ...diceOptions(ritual, onRoll),
                    ...(armed
                      ? [
                          {
                            label: "Aplicar numa arma",
                            onSelect: () =>
                              setBoosting({
                                use: plainUse(ritual.label, 0),
                                effect: effectOf(ritual),
                              }),
                          },
                        ]
                      : []),
                    { label: "Editar", onSelect: () => setEditing(index) },
                    {
                      label: "Remover",
                      danger: true,
                      onSelect: () => removeWithUndo(onChange, RITUALS, index, ritual.label),
                    },
                  ]}
                  foot={castFoot(ritual)}
                />
              </li>
            );
          })}
        </MagicList>
      )}
      <RitualPicker {...adding.control("catalog")} data={data} catalog={catalog} onPick={learn} />
    </Card>
  );
}
