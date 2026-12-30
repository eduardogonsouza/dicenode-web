import { IconCheck, IconRoute, IconStairsUp } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { TextButton } from "@/components/TextButton";
import { createId } from "@/utils/id";
import type { CharacterData, ContentRef } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import type { CreatedValues } from "@/types/character";
import { CreateForm, type CreateVariant } from "./CreateForm";
import { RichValue } from "@/components/RichValue";
import { progression, trailNex, type Gain } from "@/utils/characters/progression";
import { powerReading } from "@/utils/characters/richText";
import { withPower } from "@/utils/catalog/give";
import { AddBar, removeWithUndo, useAdding, type EntryLens, type SheetUpdate } from "./SheetCards";
import { IMAGE_FIELD, imageOf } from "@/utils/characters/sheetForms";
import { levelPlan } from "@/utils/characters/levelUp";
import {
  effortLeft,
  effortUnit,
  inEffortUnit,
  plainUse,
  powerUse,
  type ResourceUse,
} from "@/utils/characters/spending";
import { costLabel, powerCost } from "@/utils/catalog/powerCost";
import { weaponEffect } from "@/utils/characters/weaponBoost";
import { LevelUp } from "./LevelUp";
import { EffortLeft, MagicCard, MagicList, SpendFoot } from "./MagicCard";
import { Locked, PowerPicker, TrailPicker } from "./SheetPickers";
import { WeaponBoostForm, type PendingBoost } from "./WeaponBoostForm";

const GAIN_FROM: Record<Gain["kind"], string> = {
  origem: "Vem da origem",
  classe: "Vem da classe",
  trilha: "Vem da trilha",
  poder: "Vem de um poder",
};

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
      {
        name: "cost",
        label: "Custo para usar",
        placeholder: "Um número. Vazio lê do texto, 0 é grátis",
      },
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
    ...(values.cost ? { cost: values.cost } : {}),
    ...imageOf(values),
  };
}

function fromPower(power: ContentRef, bookText: string): CreatedValues {
  return {
    name: power.label,
    description: power.description ?? bookText,
    cost: power.cost ?? "",
    imageAssetId: power.imageAssetId ?? "",
  };
}

function abilityOf(gain: Gain, data: CharacterData) {
  const name = inEffortUnit(data, gain.name);
  const detail = inEffortUnit(data, gain.detail);
  const written = powerCost([detail], gain.cost);
  return {
    gain,
    name,
    detail,
    use: powerUse(name, detail, gain.cost),
    effect: data.attacks.length > 0 ? weaponEffect(detail) : null,
    variable: written?.amount === null ? inEffortUnit(data, costLabel(written)) : null,
  };
}

type Ability = ReturnType<typeof abilityOf>;

function AbilityGroup({
  title,
  abilities,
  children,
}: {
  title: string;
  abilities: Ability[];
  children: (ability: Ability) => ReactNode;
}) {
  if (abilities.length === 0) return null;
  return (
    <section className="grid grid-cols-1 gap-2.5 mt-1.5" aria-label={title}>
      <h3 className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)] text-muted">{title}</h3>
      <MagicList label={title}>{abilities.map(children)}</MagicList>
    </section>
  );
}

function AbilityCard({
  ability: { gain, name, detail, use, variable, effect },
  data,
  onUse,
  onBoost,
  onEdit,
  onRemove,
}: {
  ability: Ability;
  data: CharacterData;
  onUse: (use: ResourceUse) => void;
  onBoost: (pending: PendingBoost) => void;
  onEdit: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  const { powerIndex } = gain;
  const reading = powerReading(detail);
  const cost = use?.cost ?? variable ?? (effect ? 0 : null);
  const spend = (amount: number) => {
    const spent = use ?? plainUse(name, amount);
    if (effect) {
      onBoost({ use: spent, effect });
    } else {
      onUse(spent);
    }
  };
  return (
    <li>
      <MagicCard
        name={name}
        detail={GAIN_FROM[gain.kind]}
        text={reading.text ? <RichValue value={reading.text} /> : "Sem descrição."}
        facts={reading.facts.filter(([label]) => label !== "Custo")}
        image={gain.imageAssetId}
        menu={[
          ...(data.attacks.length > 0 && cost !== 0
            ? [
                {
                  label: "Aplicar numa arma",
                  onSelect: () => onBoost({ use: plainUse(name, 0), effect }),
                },
              ]
            : []),
          ...(powerIndex === undefined
            ? []
            : [
                { label: "Editar", onSelect: () => onEdit(powerIndex) },
                { label: "Remover", danger: true, onSelect: () => onRemove(powerIndex) },
              ]),
        ]}
        foot={
          cost !== null && (
            <SpendFoot
              cost={cost}
              unit={effortUnit(data)}
              available={effortLeft(data)}
              verb={cost === 0 ? "Aplicar" : "Usar"}
              onSpend={spend}
            />
          )
        }
      />
    </li>
  );
}

export function AbilitiesCard({ data, catalog, onChange, onUse }: AbilitiesProps) {
  const adding = useAdding();
  const [rising, setRising] = useState(false);
  const [boosting, setBoosting] = useState<PendingBoost | null>(null);
  const plan = levelPlan(data, catalog);
  const [choosingTrail, setChoosingTrail] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const edited = editing === null ? undefined : data.powers[editing];
  const editedBookText = catalog.findPower(edited?.id)?.description ?? "";
  const klass = catalog.findClass(data.klass?.id);
  const trail = catalog.findTrail(data.trail?.id);
  const opensTrail = trailNex(catalog, klass?.id);
  const { gains, next } = progression(data, catalog);
  const pending = gains.filter((gain) => gain.choose);
  const abilities = gains.filter((gain) => !gain.choose).map((gain) => abilityOf(gain, data));
  const isUsable = ({ use, variable }: Ability) => use !== null || variable !== null;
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
    ) : boosting ? (
      <WeaponBoostForm
        data={data}
        pending={boosting}
        onUse={onUse}
        onClose={() => setBoosting(null)}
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
  const abilityCard = (ability: Ability) => (
    <AbilityCard
      key={ability.gain.key}
      ability={ability}
      data={data}
      onUse={onUse}
      onBoost={setBoosting}
      onEdit={setEditing}
      onRemove={(index) => removeWithUndo(onChange, POWERS, index, ability.name)}
    />
  );
  return (
    <Card label="Habilidades" meta={<EffortLeft data={data} />} editor={editor}>
      <AddBar catalogLabel="Poder do livro" createLabel="Criar poder" onAdd={adding.start} />
      {(plan || pending.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {plan && (
            <Button onClick={() => setRising(true)}>
              <IconStairsUp aria-hidden="true" />
              Subir para NEX {plan.nex}%
            </Button>
          )}
          {pending.map(
            ({ key, nex, choose: what }) =>
              what && (
                <Button key={key} onClick={() => choose(what)}>
                  <IconCheck aria-hidden="true" />
                  Escolher {what} do NEX {nex}%
                </Button>
              ),
          )}
        </div>
      )}
      {klass ? (
        <p className="flex flex-wrap items-baseline gap-y-1 gap-x-2.5 m-0 [font:400_var(--text-sm)/1.5_var(--font-sans)] [&_b]:[font:800_var(--text-lg)/1.3_var(--font-sans)]">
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
        <p className="m-0 [font:400_var(--text-xs)/1.5_var(--font-sans)] text-muted">
          Escolha uma classe para ver as habilidades.
        </p>
      )}
      <AbilityGroup title="Para usar" abilities={abilities.filter(isUsable)}>
        {abilityCard}
      </AbilityGroup>
      <AbilityGroup
        title="Sempre valendo"
        abilities={abilities.filter((ability) => !isUsable(ability))}
      >
        {abilityCard}
      </AbilityGroup>
      {next && (
        <p className="m-0 [font:400_var(--text-xs)/1.5_var(--font-sans)] text-muted">
          Próximo, no NEX {next.nex}%: {next.names.join(", ")}.
        </p>
      )}
      <PowerPicker
        {...adding.control("catalog")}
        data={data}
        catalog={catalog}
        onPick={(power) => {
          onChange(withPower(data, power));
          adding.stop();
        }}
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
