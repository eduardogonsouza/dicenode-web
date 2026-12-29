import { useState } from "react";
import { Button } from "@/components/Button";
import { InlineEditor } from "@/components/Card";
import { PickMany } from "@/components/FormControls";
import { RichValue } from "@/components/RichValue";
import {
  applyLevel,
  canTrainMore,
  MAX_RAISED_ATTRIBUTE,
  NO_CHOICES,
  type LevelChoices,
  type levelPlan,
} from "@/utils/characters/levelUp";
import { maxVitals, pickedRef, shownVitals, VITALS } from "@/utils/characters/sheet";
import { effortLimit, effortUnit } from "@/utils/characters/spending";
import { attributes, skills } from "@/utils/ordem/skills";
import type { CharacterData, ContentRef } from "@/types/character";
import type { OrdemCatalog } from "@/types/ordem";
import { PowerPicker, RitualPicker, TrailPicker } from "./SheetPickers";

type Asked = "power" | "trail" | "ritual";

interface LevelUpProps {
  data: CharacterData;
  catalog: OrdemCatalog;
  plan: NonNullable<ReturnType<typeof levelPlan>>;
  onRise: (data: CharacterData) => void;
  onClose: () => void;
}

const ASKED: readonly { key: Asked; title: string; pick: string }[] = [
  { key: "trail", title: "Trilha", pick: "Escolher trilha" },
  { key: "power", title: "Poder", pick: "Escolher poder" },
  { key: "ritual", title: "Ritual novo", pick: "Escolher ritual" },
];

function VitalChanges({
  data,
  risen,
  catalog,
}: {
  data: CharacterData;
  risen: CharacterData;
  catalog: OrdemCatalog;
}) {
  const before = maxVitals(data, catalog);
  const after = maxVitals(risen, catalog);
  return (
    <ul
      className="flex flex-wrap gap-x-5 gap-y-1 m-0 p-0 list-none font-sans text-[length:var(--text-md)] leading-[1.4] font-semibold tabular-nums"
      aria-label="O que muda nos pontos"
      aria-live="polite"
    >
      {before &&
        after &&
        VITALS.filter(({ key }) => shownVitals(data).includes(key)).map(({ key, label }) => (
          <li key={key}>
            {label} {before[key]} → {after[key]}
          </li>
        ))}
      <li>
        Limite de {effortUnit(data)} {effortLimit(data, catalog)} → {effortLimit(risen, catalog)}
      </li>
    </ul>
  );
}

export function LevelUp({ data, catalog, plan, onRise, onClose }: LevelUpProps) {
  const [choices, setChoices] = useState<LevelChoices>(NO_CHOICES);
  const [picking, setPicking] = useState<Asked | null>(null);
  const { nex, gains, asks } = plan;
  const choose = (patch: Partial<LevelChoices>) => setChoices((now) => ({ ...now, ...patch }));
  const risen = applyLevel(data, catalog, nex, choices);
  const pick = (key: Asked) => (ref: ContentRef | null) => {
    choose({ [key]: ref });
    setPicking(null);
  };
  const toggleSkill = (skill: string) =>
    choose({
      skills: choices.skills.includes(skill)
        ? choices.skills.filter((entry) => entry !== skill)
        : [...choices.skills, skill],
    });
  const control = (key: Asked) => ({
    open: picking === key,
    onOpenChange: (open: boolean) => setPicking(open ? key : null),
    data: applyLevel(data, catalog, nex, { ...choices, [key]: null }),
    catalog,
  });
  const missing = [
    ...(asks.attribute && !choices.attribute ? ["atributo"] : []),
    ...ASKED.filter(({ key }) => asks[key] && !choices[key]).map(({ title }) =>
      title.toLowerCase(),
    ),
    ...(choices.skills.length < asks.skills ? ["perícias"] : []),
  ];

  return (
    <InlineEditor
      title={`Subir para NEX ${nex}%`}
      saveLabel={`Subir para ${nex}%`}
      onCancel={onClose}
      onSave={() => {
        onRise(risen);
        onClose();
      }}
    >
      <VitalChanges data={data} risen={risen} catalog={catalog} />
      <section className="grid gap-2" aria-label="O que você ganha">
        <h4 className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)]">O que você ganha</h4>
        <ul className="m-0 p-0 list-none grid gap-1.5">
          {gains.map((gain) => (
            <li
              key={gain.key}
              className="p-3 bg-bg border border-line rounded-md [font:400_var(--text-md)/1.5_var(--font-sans)]"
            >
              <b>{gain.name}</b>
              {gain.detail && !gain.choose && <RichValue value={gain.detail} />}
            </li>
          ))}
        </ul>
      </section>
      {asks.attribute && (
        <section className="grid gap-2" aria-label="Atributo">
          <h4 className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)]">
            Qual atributo sobe 1?
          </h4>
          <PickMany
            label="Atributo que sobe"
            options={attributes.map(({ key, label }) => ({
              value: key,
              label,
              detail:
                data.attributes[key] >= MAX_RAISED_ATTRIBUTE
                  ? `${data.attributes[key]}, no máximo`
                  : `${data.attributes[key]} → ${data.attributes[key] + 1}`,
              disabled: data.attributes[key] >= MAX_RAISED_ATTRIBUTE,
            }))}
            chosen={choices.attribute ? [choices.attribute] : []}
            onToggle={(value) =>
              choose({ attribute: attributes.find((entry) => entry.key === value)?.key ?? null })
            }
          />
        </section>
      )}
      {ASKED.filter(({ key }) => asks[key]).map(({ key, title, pick: verb }) => (
        <section key={key} className="grid gap-2" aria-label={title}>
          <h4 className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)]">{title}</h4>
          <p className="flex flex-wrap items-center gap-3 m-0 [font:600_var(--text-md)/1.4_var(--font-sans)]">
            {choices[key]?.label}
            <Button onClick={() => setPicking(key)}>{choices[key] ? "Trocar" : verb}</Button>
          </p>
        </section>
      ))}
      {asks.skills > 0 && (
        <section className="grid gap-2" aria-label="Perícias">
          <h4 className="m-0 [font:700_var(--text-md)/1.3_var(--font-sans)]">
            Perícias que sobem um grau: {choices.skills.length} de {asks.skills}
          </h4>
          <PickMany
            label="Perícias que sobem um grau"
            options={skills
              .filter((skill) => canTrainMore(data, skill.key))
              .map((skill) => {
                const trained = data.skills[skill.key]?.trained ?? 0;
                return {
                  value: skill.key,
                  label: skill.label,
                  detail: `+${trained} → +${trained + 5}`,
                  disabled:
                    choices.skills.length >= asks.skills && !choices.skills.includes(skill.key),
                };
              })}
            chosen={choices.skills}
            onToggle={toggleSkill}
          />
        </section>
      )}
      {missing.length > 0 && (
        <p className="m-0 [font:400_var(--text-xs)/1.5_var(--font-sans)] text-muted">
          Falta escolher: {missing.join(", ")}. Você pode subir agora e escolher depois na ficha.
        </p>
      )}
      <TrailPicker
        {...control("trail")}
        onPick={(trail) => pick("trail")(trail && { id: trail.id, label: trail.name })}
      />
      <PowerPicker {...control("power")} onPick={(power) => pick("power")(pickedRef(power))} />
      <RitualPicker {...control("ritual")} onPick={(ritual) => pick("ritual")(pickedRef(ritual))} />
    </InlineEditor>
  );
}
