import { IconX, IconDice5 } from "@tabler/icons-react";
import { useId, useState, type ComponentProps, type SetStateAction } from "react";
import { Choice, PaperNumber } from "@/components/PaperControls";
import { Select } from "@/components/FormControls";
import { readResourceMode, RESOURCE_MODE_KEY } from "@/utils/archive/creatureData";
import { CreatureAttacks } from "./CreatureAttacks";
import { RollReadout } from "./RollReadout";
import { rollDice } from "@/utils/dice/dice";
import { RESOURCE_OPTIONS } from "@/utils/campaigns/resource";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import type { ResourceMode } from "@/types/archive";
import type { RollResult } from "@/types/dice";
import type { SkillSpec } from "@/types/ordem";
import { creatureSkillTest, skillIsActive } from "@/utils/archive/creatureRolls";
import { readNumber, readText } from "@/utils/archive/entries";
import { NumberField } from "@/components/NumberField";
import { IconButton } from "@/components/IconButton";
import { RichField } from "@/components/RichField";
import { PanelNote } from "@/components/PanelText";
import { ArchiveSectionTitle } from "@/components/ArchiveParts";

interface CreatureSheetProps {
  data: Record<string, unknown>;
  notes: string;
  onData: (data: SetStateAction<Record<string, unknown>>) => void;
  onNotes: (notes: string) => void;
}

interface StatProps {
  label: string;
  value: number | null;
  onChange: (value: number | "") => void;
}

interface ProseProps {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}

const TRAINING_OPTIONS = [0, 5, 10, 15].map((level) => ({
  value: level,
  label: level === 0 ? "destreinado" : `+${level}`,
}));
const ELEMENT_OPTIONS = [
  { value: "", label: "Sem elemento" },
  ...elements.map((element) => ({ value: element.value, label: element.label })),
];

function Stat({ label, value, onChange }: StatProps) {
  const id = useId();
  return (
    <ArchiveStat>
      <label htmlFor={id}>{label}</label>
      <NumberField
        id={id}
        live
        stepLabel={label.toLowerCase()}
        placeholder="—"
        value={value}
        onCommit={onChange}
        onClear={() => onChange("")}
      />
    </ArchiveStat>
  );
}

function Prose({ label, value, placeholder, onChange }: ProseProps) {
  return (
    <section className="grid gap-1.5 mt-4">
      <ArchiveSectionTitle>{label}</ArchiveSectionTitle>
      <RichField label={label} value={value} placeholder={placeholder} onChange={onChange} />
    </section>
  );
}

export function CreatureSheet({ data, notes, onData, onNotes }: CreatureSheetProps) {
  const [roll, setRoll] = useState<RollResult | null>(null);
  const set = (key: string, value: unknown) => onData({ ...data, [key]: value });
  const resource = readResourceMode(data);
  const active = skills.filter((skill) => skillIsActive(data, skill));
  const inactive = skills.filter((skill) => !skillIsActive(data, skill));
  const skillTest = (skill: SkillSpec) => setRoll(rollDice(creatureSkillTest(data, skill)));

  const removeSkill = (skill: SkillSpec) => {
    const next = { ...data };
    delete next[`sk_${skill.key}`];
    delete next[`sk_${skill.key}_treino`];
    delete next[`sk_${skill.key}_outros`];
    onData(next);
  };

  return (
    <div className="@container/creature grid min-w-0 grid-cols-1 gap-1">
      <div className="grid grid-cols-1 gap-[8px_12px] mt-3 @min-[300px]/creature:@max-[620px]/creature:grid-cols-2 @min-[620px]/creature:grid-cols-4">
        <Stat label="VD" value={readNumber(data, "vd")} onChange={(value) => set("vd", value)} />
        <ArchiveStat data-wide>
          <label htmlFor="creature-element">Elemento</label>
          <Select
            id="creature-element"
            className="[--field-height:34px] [--field-pad:6px]"
            value={readText(data, "elemento")}
            options={ELEMENT_OPTIONS}
            onChange={(event) => set("elemento", event.currentTarget.value)}
          />
        </ArchiveStat>
        <Stat label="PV" value={readNumber(data, "pv")} onChange={(value) => set("pv", value)} />
        <Stat
          label="Defesa"
          value={readNumber(data, "defesa")}
          onChange={(value) => set("defesa", value)}
        />
        <Stat
          label="Deslocamento (m)"
          value={readNumber(data, "deslocamento")}
          onChange={(value) => set("deslocamento", value)}
        />
        {resource === "pd" ? (
          <Stat label="PD" value={readNumber(data, "pd")} onChange={(value) => set("pd", value)} />
        ) : (
          <>
            <Stat
              label="PE"
              value={readNumber(data, "pe")}
              onChange={(value) => set("pe", value)}
            />
            <Stat
              label="SAN"
              value={readNumber(data, "san")}
              onChange={(value) => set("san", value)}
            />
          </>
        )}
      </div>

      <div className="flex mt-2">
        <Choice
          label="Recursos da criatura"
          value={resource}
          options={RESOURCE_OPTIONS}
          onChange={(mode: ResourceMode) => set(RESOURCE_MODE_KEY, mode)}
        />
      </div>

      <section className="grid gap-1.5 mt-4">
        <ArchiveSectionTitle>Atributos</ArchiveSectionTitle>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,145px),1fr))] gap-2 text-center">
          {attributes.map((attribute) => (
            <Stat
              key={attribute.key}
              label={attribute.short}
              value={readNumber(data, attribute.key)}
              onChange={(value) => set(attribute.key, value)}
            />
          ))}
        </div>
      </section>

      <CreatureAttacks data={data} onData={onData} />

      <section className="grid gap-1.5 mt-4" aria-label="Perícias">
        <ArchiveSectionTitle>Perícias</ArchiveSectionTitle>
        {roll && <RollReadout roll={roll} className="py-2 px-3" />}
        {active.length === 0 && <PanelNote>Nenhuma perícia anotada.</PanelNote>}
        {active.map((skill) => (
          <div
            key={skill.key}
            className="[&>:not(button)]:min-w-0 [&_input[type=number]]:w-full grid [grid-template-columns:minmax(0,1fr)_128px_64px_auto] items-center gap-[6px_10px] min-h-[var(--control-height,34px)] [border-bottom:1px_solid_var(--line)] max-sm:grid-cols-[minmax(0,1fr)_96px_52px_auto]"
          >
            <button
              type="button"
              className="focus-visible:outline-brand flex items-center gap-1.5 min-w-0 p-0 [font:700_var(--text-sm)/1.2_var(--font-sans)] text-left text-text [background:none] border-0 [&_svg]:flex-none [&_svg]:w-[15px] [&_svg]:h-[15px] [&_svg]:text-muted hover:[&_svg]:text-text"
              onClick={() => skillTest(skill)}
            >
              <IconDice5 aria-hidden="true" />
              {skill.label}
              <span className="font-normal text-muted">{skill.attribute}</span>
            </button>
            <Select
              className="[--field-height:34px] [--field-pad:6px]"
              aria-label={`Treino em ${skill.label}`}
              value={readNumber(data, `sk_${skill.key}_treino`) ?? 0}
              options={TRAINING_OPTIONS}
              onChange={(event) => set(`sk_${skill.key}_treino`, Number(event.currentTarget.value))}
            />
            <PaperNumber
              live
              aria-label={`Outros bônus em ${skill.label}`}
              value={readNumber(data, `sk_${skill.key}_outros`) ?? 0}
              onCommit={(bonus) => set(`sk_${skill.key}_outros`, bonus)}
            />
            <IconButton label={`Tirar ${skill.label}`} onClick={() => removeSkill(skill)}>
              <IconX aria-hidden="true" />
            </IconButton>
          </div>
        ))}
        {inactive.length > 0 && (
          <Select
            className="[--field-height:34px] [--field-pad:6px]"
            aria-label="Pôr perícia"
            value=""
            options={[
              { value: "", label: "Pôr perícia…" },
              ...inactive.map((skill) => ({ value: skill.key, label: skill.label })),
            ]}
            onChange={(event) => {
              const key = event.currentTarget.value;
              if (key) {
                onData({ ...data, [`sk_${key}`]: true, [`sk_${key}_treino`]: 5 });
              }
            }}
          />
        )}
      </section>

      <Prose
        label="Resistências"
        value={readText(data, "resistencias")}
        placeholder="Balístico 10, imune a Morte, vulnerável a Energia"
        onChange={(value) => set("resistencias", value)}
      />
      <Prose
        label="Ações"
        value={readText(data, "acoes")}
        placeholder="Garras. +12 (2d6+4 corte)."
        onChange={(value) => set("acoes", value)}
      />
      <Prose
        label="Habilidades"
        value={readText(data, "habilidades")}
        placeholder="Passivas, reações e rituais"
        onChange={(value) => set("habilidades", value)}
      />
      <Prose
        label="Notas do mestre"
        value={notes}
        placeholder="De onde veio, como usar, o que os jogadores ainda não sabem"
        onChange={onNotes}
      />
    </div>
  );
}

function ArchiveStat({ children, ...props }: ComponentProps<"div">) {
  return (
    <div
      className="grid min-w-0 grid-cols-1 content-end gap-0.5 @min-[300px]/creature:data-wide:col-span-2 [&_label]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_label]:text-muted [&>span]:min-w-0 [&_input]:flex-1 [&_input[data-stepped]]:h-[34px] [&_input[data-stepped]]:px-1.5 [&_input]:[font:400_var(--text-stat)/1_var(--font-stencil)] pointer-coarse:[&_input]:text-[length:var(--text-stat)]!"
      {...props}
    >
      {children}
    </div>
  );
}
