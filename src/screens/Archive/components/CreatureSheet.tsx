import { AnimatePresence, motion } from "motion/react";
import { IconX, IconDice5, IconPlus } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Choice, inputClass } from "@/components/PaperControls";
import { Select } from "@/components/FormControls";
import {
  newAttack,
  readAttacks,
  readResourceMode,
  resolveAttacks,
  RESOURCE_MODE_KEY,
  writeAttacks,
} from "@/utils/archive/creatureData";
import { RollReadout } from "./RollReadout";
import {
  formatExpression,
  ignoredDiceNote,
  parseDiceExpression,
  rollDice,
} from "@/utils/dice/dice";
import { attributes, elements, skills } from "@/utils/ordem/skills";
import { plural } from "@/utils/format";
import type { CreatureAttack, ResourceMode } from "@/types/archive";
import type { RollRequest, RollResult } from "@/types/dice";
import type { SkillSpec } from "@/types/ordem";
import { creatureSkillTest, skillIsActive } from "@/utils/archive/creatureRolls";
import { readNumber, readText } from "@/utils/archive/entries";
import { Button } from "@/components/Button";
import { textButtonClass } from "@/components/TextButton";
import { NumberField } from "@/components/NumberField";
import { IconButton } from "@/components/IconButton";
import { RichField } from "@/components/RichField";
import {
  ARCHIVE_SECTION,
  ARCHIVE_SECTION_TITLE,
  ARCHIVE_INK_BUTTON,
} from "@/components/archiveClasses";
import { PANEL_MUTED } from "@/components/panelClasses";

const ARCHIVE_STAT = [
  "grid min-w-0 grid-cols-1 content-end gap-0.5 @min-[300px]/creature:data-wide:col-span-2 [&_label]:[font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "[&_label]:text-muted [&>span]:min-w-0 [&_input]:flex-1 [&_input[data-stepped]]:h-[34px] [&_input[data-stepped]]:px-1.5",
  "[&_input]:[font:400_var(--text-stat)/1_var(--font-stencil)] pointer-coarse:[&_input]:text-[length:var(--text-stat)]!",
].join(" ");

const ARCHIVE_SHEET = "@container/creature grid min-w-0 grid-cols-1 gap-1";

const ARCHIVE_STATS =
  "grid grid-cols-1 gap-[8px_12px] mt-3 @min-[300px]/creature:@max-[620px]/creature:grid-cols-2 @min-[620px]/creature:grid-cols-4";

const ARCHIVE_SELECT = "[--field-height:34px] [--field-pad:6px]";

const ARCHIVE_RESOURCE_ROW = "flex mt-2";

const ARCHIVE_ATTRIBUTES =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,145px),1fr))] gap-2 text-center";

const ARCHIVE_ROLL = "py-2 px-3";

const ARCHIVE_ATTACK = [
  "grid [grid-template-columns:minmax(0,1.2fr)_64px_minmax(0,1.2fr)_auto] items-center gap-[6px_10px]",
  "min-h-[var(--control-height,34px)] [border-bottom:1px_solid_var(--line)] [&>*]:min-w-0 [&_input[type=number]]:w-full",
  "max-sm:[&_input:nth-of-type(3)]:col-span-full max-sm:grid-cols-[minmax(0,1fr)_56px]",
].join(" ");

const ARCHIVE_ATTACK_ACTIONS = "flex gap-1 max-sm:col-span-full";

const ARCHIVE_SKILL = [
  "[&>:not(button)]:min-w-0 [&_input[type=number]]:w-full grid [grid-template-columns:minmax(0,1fr)_128px_64px_auto]",
  "items-center gap-[6px_10px] min-h-[var(--control-height,34px)] [border-bottom:1px_solid_var(--line)]",
  "max-sm:grid-cols-[minmax(0,1fr)_96px_52px_auto]",
].join(" ");

const ARCHIVE_SKILL_ROLL = [
  "focus-visible:outline-brand flex items-center gap-1.5 min-w-0 p-0",
  "[font:700_var(--text-sm)/1.2_var(--font-sans)] text-left text-text [background:none] border-0 [&_svg]:flex-none",
  "[&_svg]:w-[15px] [&_svg]:h-[15px] [&_svg]:text-muted hover:[&_svg]:text-text",
].join(" ");

const ARCHIVE_ATTRIBUTE = "font-normal text-muted";

interface CreatureSheetProps {
  data: Record<string, unknown>;
  notes: string;
  onData: (data: Record<string, unknown>) => void;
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

const RESOURCES = [
  { value: "pe-san", label: "PE e SAN" },
  { value: "pd", label: "PD" },
] as const;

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
    <div className={ARCHIVE_STAT}>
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
    </div>
  );
}

function Prose({ label, value, placeholder, onChange }: ProseProps) {
  return (
    <section className={ARCHIVE_SECTION}>
      <h3 className={ARCHIVE_SECTION_TITLE}>{label}</h3>
      <RichField label={label} value={value} placeholder={placeholder} onChange={onChange} />
    </section>
  );
}

export function CreatureSheet({ data, notes, onData, onNotes }: CreatureSheetProps) {
  const [roll, setRoll] = useState<RollResult | null>(null);
  const set = (key: string, value: unknown) => onData({ ...data, [key]: value });
  const resource = readResourceMode(data);
  const attacks = readAttacks(data);
  const parsed = attacks.length === 0 ? resolveAttacks(data, readText(data, "acoes")) : null;
  const active = skills.filter((skill) => skillIsActive(data, skill));
  const inactive = skills.filter((skill) => !skillIsActive(data, skill));
  const toss = (request: RollRequest) => setRoll(rollDice(request));

  const changeAttack = (index: number, patch: Partial<CreatureAttack>) =>
    onData(
      writeAttacks(
        data,
        attacks.map((attack, at) => (at === index ? { ...attack, ...patch } : attack)),
      ),
    );

  const skillTest = (skill: SkillSpec) => toss(creatureSkillTest(data, skill));

  const removeSkill = (skill: SkillSpec) => {
    const next = { ...data };
    delete next[`sk_${skill.key}`];
    delete next[`sk_${skill.key}_treino`];
    delete next[`sk_${skill.key}_outros`];
    onData(next);
  };

  return (
    <div className={ARCHIVE_SHEET}>
      <div className={ARCHIVE_STATS}>
        <Stat label="VD" value={readNumber(data, "vd")} onChange={(value) => set("vd", value)} />
        <div className={ARCHIVE_STAT} data-wide>
          <label htmlFor="creature-element">Elemento</label>
          <Select
            id="creature-element"
            className={ARCHIVE_SELECT}
            value={readText(data, "elemento")}
            options={ELEMENT_OPTIONS}
            onChange={(event) => set("elemento", event.currentTarget.value)}
          />
        </div>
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

      <div className={ARCHIVE_RESOURCE_ROW}>
        <Choice
          label="Recursos da criatura"
          value={resource}
          options={RESOURCES}
          onChange={(mode: ResourceMode) => set(RESOURCE_MODE_KEY, mode)}
        />
      </div>

      <section className={ARCHIVE_SECTION}>
        <h3 className={ARCHIVE_SECTION_TITLE}>Atributos</h3>
        <div className={ARCHIVE_ATTRIBUTES}>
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

      <section className={ARCHIVE_SECTION} aria-label="Ataques">
        <h3 className={ARCHIVE_SECTION_TITLE}>Ataques</h3>
        <AnimatePresence>
          {roll && (
            <motion.div
              key="roll"
              exit={{ opacity: 0, y: 18 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <RollReadout roll={roll} className={ARCHIVE_ROLL} />
            </motion.div>
          )}
        </AnimatePresence>
        {attacks.map((attack, index) => (
          <div key={attack.id} className={ARCHIVE_ATTACK}>
            <input
              className={inputClass}
              aria-label={`Nome do ataque ${index + 1}`}
              placeholder="Garras"
              value={attack.name}
              onChange={(event) => changeAttack(index, { name: event.currentTarget.value })}
            />
            <NumberField
              className={inputClass}
              live
              stepLabel={`bônus do ataque ${index + 1}`}
              aria-label={`Bônus do ataque ${index + 1}`}
              value={attack.bonus}
              onCommit={(bonus) => changeAttack(index, { bonus })}
            />
            <input
              className={inputClass}
              aria-label={`Dano do ataque ${index + 1}`}
              placeholder="2d6+4 corte"
              value={attack.damage}
              onChange={(event) => changeAttack(index, { damage: event.currentTarget.value })}
            />
            <span className={ARCHIVE_ATTACK_ACTIONS}>
              <button
                type="button"
                className={ARCHIVE_INK_BUTTON}
                onClick={() =>
                  toss({ sides: 20, count: 1, modifier: attack.bonus, label: attack.name })
                }
              >
                Teste
              </button>
              <button
                type="button"
                className={ARCHIVE_INK_BUTTON}
                disabled={!parseDiceExpression(attack.damage)}
                onClick={() => {
                  const damage = parseDiceExpression(attack.damage);
                  if (damage) {
                    toss({
                      ...damage,
                      mode: "sum",
                      label: `${attack.name} · ${formatExpression(damage)}${ignoredDiceNote(attack.damage)}`,
                    });
                  }
                }}
              >
                Dano
              </button>
              <IconButton
                label={`Tirar o ataque ${attack.name}`}
                onClick={() =>
                  onData(
                    writeAttacks(
                      data,
                      attacks.filter((_, at) => at !== index),
                    ),
                  )
                }
              >
                <IconX aria-hidden="true" />
              </IconButton>
            </span>
          </div>
        ))}
        {parsed && parsed.attacks.length > 0 && (
          <p className={PANEL_MUTED}>
            Achei {plural(parsed.attacks.length, "ataque", "ataques")} no texto de ações.{" "}
            <button
              type="button"
              className={textButtonClass()}
              onClick={() =>
                onData(
                  writeAttacks(
                    data,
                    parsed.attacks.map((attack) => ({ ...attack, id: newAttack().id })),
                  ),
                )
              }
            >
              Transformar em ataques roláveis
            </button>
          </p>
        )}
        <div>
          <Button
            tone="primary"
            onClick={() => onData(writeAttacks(data, [...attacks, newAttack()]))}
          >
            <IconPlus aria-hidden="true" />
            Criar ataque
          </Button>
        </div>
      </section>

      <section className={ARCHIVE_SECTION} aria-label="Perícias">
        <h3 className={ARCHIVE_SECTION_TITLE}>Perícias</h3>
        {active.length === 0 && <p className={PANEL_MUTED}>Nenhuma perícia anotada.</p>}
        {active.map((skill) => (
          <div key={skill.key} className={ARCHIVE_SKILL}>
            <button type="button" className={ARCHIVE_SKILL_ROLL} onClick={() => skillTest(skill)}>
              <IconDice5 aria-hidden="true" />
              {skill.label}
              <span className={ARCHIVE_ATTRIBUTE}>{skill.attribute}</span>
            </button>
            <Select
              className={ARCHIVE_SELECT}
              aria-label={`Treino em ${skill.label}`}
              value={readNumber(data, `sk_${skill.key}_treino`) ?? 0}
              options={TRAINING_OPTIONS}
              onChange={(event) => set(`sk_${skill.key}_treino`, Number(event.currentTarget.value))}
            />
            <NumberField
              className={inputClass}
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
            className={ARCHIVE_SELECT}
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
