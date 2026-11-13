import { AnimatePresence } from "motion/react";
import { IconX, IconDice5, IconPlus } from "@tabler/icons-react";
import { useId, useState } from "react";
import { Choice, inputClass } from "@/components/PaperControls";
import { newAttack, readAttacks, resolveAttacks, writeAttacks } from "@/features/bestiary/attacks";
import { RESOURCE_MODE_KEY, readResourceMode } from "@/features/bestiary/resources";
import { RollReadout } from "@/features/dice/RollReadout";
import { formatExpression, parseDiceExpression, rollDice } from "@/features/dice/dice";
import { attributes, elements, skills } from "@/features/ordem/skills";
import { plural } from "@/lib/plural";
import type { CreatureAttack, ResourceMode } from "@/types/bestiary";
import type { RollRequest, RollResult } from "@/types/dice";
import type { SkillSpec } from "@/types/ordem";
import { creatureSkillTest, skillIsActive } from "./creatureRolls";
import { readNumber, readText } from "./entries";
import styles from "./archive.module.scss";
import { textButtonClass } from "@/components/TextButton";
import { NumberField } from "@/components/NumberField";
import { IconButton } from "@/components/IconButton";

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

const TRAINING = [0, 5, 10, 15];

function Stat({ label, value, onChange }: StatProps) {
  const id = useId();
  return (
    <div className={styles.archiveStat}>
      <label htmlFor={id}>{label}</label>
      <NumberField
        id={id}
        live
        placeholder="—"
        value={value}
        onCommit={onChange}
        onClear={() => onChange("")}
      />
    </div>
  );
}

function Prose({ label, value, placeholder, onChange }: ProseProps) {
  const id = useId();
  return (
    <section className={styles.archiveSection}>
      <h3 className={styles.archiveSectionTitle}>
        <label htmlFor={id}>{label}</label>
      </h3>
      <textarea
        id={id}
        className={styles.archiveProse}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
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
    <div className={styles.archiveSheet}>
      <div className={styles.archiveStats}>
        <Stat label="VD" value={readNumber(data, "vd")} onChange={(value) => set("vd", value)} />
        <div className={styles.archiveStat} data-wide>
          <label htmlFor="creature-element">Elemento</label>
          <select
            id="creature-element"
            className={styles.archiveSelect}
            value={readText(data, "elemento")}
            onChange={(event) => set("elemento", event.currentTarget.value)}
          >
            <option value="">Sem elemento</option>
            {elements.map((element) => (
              <option key={element.value} value={element.value}>
                {element.label}
              </option>
            ))}
          </select>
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

      <div className={styles.archiveResourceRow}>
        <Choice
          label="Recursos da criatura"
          value={resource}
          options={RESOURCES}
          onChange={(mode: ResourceMode) => set(RESOURCE_MODE_KEY, mode)}
        />
      </div>

      <section className={styles.archiveSection}>
        <h3 className={styles.archiveSectionTitle}>Atributos</h3>
        <div className={styles.archiveAttributes}>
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

      <section className={styles.archiveSection} aria-label="Ataques">
        <h3 className={styles.archiveSectionTitle}>Ataques</h3>
        <AnimatePresence>
          {roll && <RollReadout key="roll" roll={roll} className={styles.archiveRoll} />}
        </AnimatePresence>
        {attacks.map((attack, index) => (
          <div key={attack.id} className={styles.archiveAttack}>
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
            <span className={styles.archiveAttackActions}>
              <button
                type="button"
                className={styles.archiveInkButton}
                onClick={() =>
                  toss({ sides: 20, count: 1, modifier: attack.bonus, label: attack.name })
                }
              >
                Teste
              </button>
              <button
                type="button"
                className={styles.archiveInkButton}
                disabled={!parseDiceExpression(attack.damage)}
                onClick={() => {
                  const damage = parseDiceExpression(attack.damage);
                  if (damage) {
                    toss({
                      ...damage,
                      mode: "sum",
                      label: `${attack.name} · ${formatExpression(damage)}`,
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
          <p className={styles.archiveHint}>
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
        <button
          type="button"
          className={textButtonClass()}
          onClick={() => onData(writeAttacks(data, [...attacks, newAttack()]))}
        >
          <IconPlus aria-hidden="true" /> Pôr ataque
        </button>
      </section>

      <section className={styles.archiveSection} aria-label="Perícias">
        <h3 className={styles.archiveSectionTitle}>Perícias</h3>
        {active.length === 0 && <p className={styles.archiveHint}>Nenhuma perícia anotada.</p>}
        {active.map((skill) => (
          <div key={skill.key} className={styles.archiveSkill}>
            <button
              type="button"
              className={styles.archiveSkillRoll}
              onClick={() => skillTest(skill)}
            >
              <IconDice5 aria-hidden="true" />
              {skill.label}
              <span className={styles.archiveAttribute}>{skill.attribute}</span>
            </button>
            <select
              className={styles.archiveSelect}
              aria-label={`Treino em ${skill.label}`}
              value={readNumber(data, `sk_${skill.key}_treino`) ?? 0}
              onChange={(event) => set(`sk_${skill.key}_treino`, Number(event.currentTarget.value))}
            >
              {TRAINING.map((level) => (
                <option key={level} value={level}>
                  {level === 0 ? "destreinado" : `+${level}`}
                </option>
              ))}
            </select>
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
          <select
            className={styles.archiveSelect}
            aria-label="Pôr perícia"
            value=""
            onChange={(event) => {
              const key = event.currentTarget.value;
              if (key) {
                onData({ ...data, [`sk_${key}`]: true, [`sk_${key}_treino`]: 5 });
              }
            }}
          >
            <option value="">Pôr perícia…</option>
            {inactive.map((skill) => (
              <option key={skill.key} value={skill.key}>
                {skill.label}
              </option>
            ))}
          </select>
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
