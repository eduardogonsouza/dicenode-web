import { IconCheck, IconRoute, IconStairsUp } from "@tabler/icons-react";
import { useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { TextButton } from "@/components/TextButton";
import { createId } from "@/utils/id";
import type { CharacterData, ContentRef } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import type { CreatedValues } from "@/types/character";
import { CreateForm, type CreateVariant } from "./CreateForm";
import { EntryCard } from "./EntryCard";
import { RichValue } from "@/components/RichValue";
import { progression, trailNex, type Gain } from "@/utils/characters/progression";
import { powerReading } from "@/utils/characters/richText";
import { pickedRef } from "@/utils/characters/sheet";
import { AddBar, removeWithUndo, useAdding, type EntryLens, type SheetUpdate } from "./SheetCards";
import { IMAGE_FIELD, imageOf } from "@/utils/characters/sheetForms";
import { levelPlan } from "@/utils/characters/levelUp";
import { powerUse, type ResourceUse } from "@/utils/characters/spending";
import { LevelUp } from "./LevelUp";
import { UseCell } from "./UseCell";
import { Locked, PowerPicker, TrailPicker } from "./SheetPickers";
import { PANEL_LIST } from "@/components/panelClasses";
import { ENTRIES, SHEET_NOTE } from "@/components/sheetClasses";

const TRAIL_LINE = [
  "flex flex-wrap items-baseline gap-y-1 gap-x-2.5 m-0 [font:400_var(--text-sm)/1.5_var(--font-sans)]",
  "[&_b]:[font:800_var(--text-lg)/1.3_var(--font-sans)]",
].join(" ");

const TIMELINE = `${PANEL_LIST} grid`;

const STEP = [
  "grid grid-cols-[52px_minmax(0,1fr)] gap-x-3 py-2.5 not-first:border-t not-first:border-dashed",
  "not-first:border-line",
].join(" ");

const STEP_LABEL = [
  "pt-2.5 [font:400_var(--text-display-md)/1_var(--font-stencil)] text-right data-word:pt-[13px]",
  "data-word:[font:600_var(--text-xs)/1.2_var(--font-sans)] data-word:text-muted",
].join(" ");

interface AbilitiesProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  onChange: SheetUpdate;
  onUse: (use: ResourceUse) => void;
}

const POWERS: EntryLens<ContentRef> = {
  read: (data) => data.powers,
  write: (data, powers) => ({ ...data, powers }),
};

const POWER_VARIANTS: CreateVariant[] = [
  {
    value: "poder",
    label: "Poder",
    fields: [
      { name: "name", label: "Nome", required: true },
      { name: "description", label: "O que o poder faz", long: true },
      IMAGE_FIELD,
    ],
  },
];

function toPower(values: CreatedValues, id = createId("poder"), bookText = ""): ContentRef {
  const description = values.description ?? "";
  return {
    id,
    label: values.name ?? "",
    ...(description && description !== bookText ? { description } : {}),
    ...imageOf(values),
  };
}

function fromPower(power: ContentRef, bookText: string): CreatedValues {
  return {
    name: power.label,
    description: power.description ?? bookText,
    imageAssetId: power.imageAssetId ?? "",
  };
}

function stepLabel(gain: Gain) {
  if (gain.nex === null) {
    return gain.kind === "origem" ? "Origem" : "Extras";
  }
  return gain.nex === 0 ? "Início" : `${gain.nex}%`;
}

function byStep(gains: Gain[]) {
  return gains.reduce<Array<{ label: string; gains: Gain[] }>>((steps, gain) => {
    const label = stepLabel(gain);
    const last = steps.at(-1);
    if (last?.label === label) {
      last.gains.push(gain);
      return steps;
    }
    return [...steps, { label, gains: [gain] }];
  }, []);
}

function GainRow({
  gain,
  data,
  onUse,
  onChoose,
  onEdit,
  onRemove,
}: {
  gain: Gain;
  data: CharacterData;
  onUse: (use: ResourceUse) => void;
  onChoose: (what: "trilha" | "poder") => void;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  const { choose, powerIndex } = gain;
  const reading = powerReading(gain.detail);
  const use = choose ? null : powerUse(gain.name, gain.detail);
  return (
    <li>
      <EntryCard
        kind={gain.kind}
        name={gain.name}
        imageAssetId={gain.imageAssetId}
        pending={Boolean(choose)}
        facts={choose ? undefined : reading.facts}
        quick={
          choose ? (
            <Button
              tone="primary"
              aria-label={`Escolher ${choose} do NEX ${gain.nex}%`}
              onClick={() => onChoose(choose)}
            >
              <IconCheck aria-hidden="true" />
              Escolher {choose}
            </Button>
          ) : (
            use && (
              <UseCell
                data={data}
                verb="Usar"
                subject={gain.name}
                cost={use.cost}
                value={use.bonus > 0 ? `+${use.bonus}` : "usar"}
                onUse={() => onUse(use)}
              />
            )
          )
        }
        onEdit={powerIndex === undefined ? undefined : () => onEdit(powerIndex)}
        onRemove={powerIndex === undefined ? undefined : () => onRemove(powerIndex)}
      >
        {choose ? null : reading.text ? <RichValue value={reading.text} /> : "Sem descrição."}
      </EntryCard>
    </li>
  );
}

export function AbilitiesCard({ data, catalog, onChange, onUse }: AbilitiesProps) {
  const adding = useAdding();
  const [rising, setRising] = useState(false);
  const plan = levelPlan(data, catalog);
  const [choosingTrail, setChoosingTrail] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const edited = editing === null ? undefined : data.powers[editing];
  const editedBookText = catalog.findPower(edited?.id)?.description ?? "";
  const klass = catalog.findClass(data.klass?.id);
  const trail = catalog.findTrail(data.trail?.id);
  const opensTrail = trailNex(catalog, klass?.id);
  const { gains, next } = progression(data, catalog);
  const owned = gains.filter((gain) => !gain.choose).length;
  const addPower = (power: ContentRef) => {
    onChange({ ...data, powers: [...data.powers, power] });
    adding.stop();
  };
  const choose = (what: "trilha" | "poder") =>
    what === "trilha" ? setChoosingTrail(true) : adding.start("catalog");
  const editor =
    rising && plan ? (
      <LevelUp
        data={data}
        catalog={catalog}
        plan={plan}
        onRise={onChange}
        onClose={() => setRising(false)}
      />
    ) : adding.creating ? (
      <CreateForm
        title="Criar poder"
        variants={POWER_VARIANTS}
        onClose={adding.stop}
        onSave={(values) => addPower(toPower(values))}
      />
    ) : (
      edited && (
        <CreateForm
          title="Editar poder"
          variants={POWER_VARIANTS}
          values={fromPower(edited, editedBookText)}
          onClose={() => setEditing(null)}
          onSave={(values) =>
            onChange({
              ...data,
              powers: data.powers.map((power, at) =>
                at === editing ? toPower(values, power.id, editedBookText) : power,
              ),
            })
          }
        />
      )
    );
  return (
    <Card label="Habilidades" meta={`${owned} em uso`} editor={editor}>
      <AddBar catalogLabel="Poder do livro" createLabel="Criar poder" onAdd={adding.start} />
      {plan && (
        <Button className="justify-self-start" onClick={() => setRising(true)}>
          <IconStairsUp aria-hidden="true" />
          Subir para NEX {plan.nex}%
        </Button>
      )}
      {klass ? (
        <p className={TRAIL_LINE}>
          {trail ? (
            <>
              Trilha <b>{trail.name}</b>
              <TextButton onClick={() => setChoosingTrail(true)}>
                <IconRoute aria-hidden="true" />
                Trocar trilha
              </TextButton>
            </>
          ) : data.progression.nex < opensTrail ? (
            <Locked>A trilha abre no NEX {opensTrail}%</Locked>
          ) : (
            "Sem trilha ainda."
          )}
        </p>
      ) : (
        <p className={SHEET_NOTE}>Escolha uma classe para ver as habilidades.</p>
      )}
      {gains.length > 0 && (
        <ol className={TIMELINE} aria-label="Habilidades por NEX">
          {byStep(gains).map((step) => (
            <li key={step.label} className={STEP}>
              <span className={STEP_LABEL} data-word={!step.label.endsWith("%") || undefined}>
                {step.label}
              </span>
              <ul className={ENTRIES}>
                {step.gains.map((gain) => (
                  <GainRow
                    key={gain.key}
                    gain={gain}
                    data={data}
                    onUse={onUse}
                    onChoose={choose}
                    onEdit={setEditing}
                    onRemove={(index) => removeWithUndo(onChange, POWERS, index, gain.name)}
                  />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      {next && (
        <p className={SHEET_NOTE}>
          Próximo, no NEX {next.nex}%: {next.names.join(", ")}.
        </p>
      )}
      <PowerPicker
        {...adding.control("catalog")}
        data={data}
        catalog={catalog}
        onPick={(power) => addPower(pickedRef(power))}
      />
      <TrailPicker
        open={choosingTrail}
        onOpenChange={setChoosingTrail}
        data={data}
        catalog={catalog}
        onPick={(picked) => {
          onChange({ ...data, trail: picked ? { id: picked.id, label: picked.name } : null });
          setChoosingTrail(false);
        }}
      />
    </Card>
  );
}
