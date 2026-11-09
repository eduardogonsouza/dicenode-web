import { Dices, Plus, X } from "lucide-react";
import { useId, useState, type ChangeEvent } from "react";
import { Choice, inputClass } from "@/components/PaperControls";
import { newAttack, readAttacks, resolveAttacks, writeAttacks } from "@/features/bestiary/attacks";
import { RESOURCE_MODE_KEY, readResourceMode } from "@/features/bestiary/resources";
import { RollReadout } from "@/features/dice/RollReadout";
import { formatExpression, parseDiceExpression, rollDice } from "@/features/dice/dice";
import { attributes, elements, skills } from "@/features/ordem/skills";
import type { CreatureAttack, ResourceMode } from "@/types/bestiary";
import type { RollRequest, RollResult } from "@/types/dice";
import type { SkillSpec } from "@/types/ordem";
import { readNumber, readText } from "./entries";
import styles from "./Archive.module.css";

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
  wide?: boolean;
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

function numberFrom(event: ChangeEvent<HTMLInputElement>): number | "" {
  return event.currentTarget.value === "" ? "" : event.currentTarget.valueAsNumber;
}

function Stat({ label, value, onChange, wide }: StatProps) {
  const id = useId();
  return (
    <div className={styles.stat} data-wide={wide || undefined}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        placeholder="—"
        value={value ?? ""}
        onChange={(event) => onChange(numberFrom(event))}
      />
    </div>
  );
}

function Prose({ label, value, placeholder, onChange }: ProseProps) {
  const id = useId();
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>
        <label htmlFor={id}>{label}</label>
      </h3>
      <textarea
        id={id}
        className={styles.prose}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </section>
  );
}

function skillIsActive(data: Record<string, unknown>, skill: SkillSpec) {
  return (
    data[`sk_${skill.key}`] === true ||
    (readNumber(data, `sk_${skill.key}_treino`) ?? 0) +
      (readNumber(data, `sk_${skill.key}_outros`) ?? 0) !==
      0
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

  const skillTest = (skill: SkillSpec) => {
    const attribute = attributes.find((entry) => entry.short === skill.attribute);
    const dice = attribute ? (readNumber(data, attribute.key) ?? 1) : 1;
    toss({
      sides: 20,
      count: dice > 0 ? dice : 2,
      mode: dice > 0 ? "keep-highest" : "keep-lowest",
      modifier:
        (readNumber(data, `sk_${skill.key}_treino`) ?? 0) +
        (readNumber(data, `sk_${skill.key}_outros`) ?? 0),
      label: skill.label,
    });
  };

  const removeSkill = (skill: SkillSpec) => {
    const next = { ...data };
    delete next[`sk_${skill.key}`];
    delete next[`sk_${skill.key}_treino`];
    delete next[`sk_${skill.key}_outros`];
    onData(next);
  };

  return (
    <div className={styles.sheet}>
      <div className={styles.stats}>
        <Stat label="VD" value={readNumber(data, "vd")} onChange={(value) => set("vd", value)} />
        <div className={styles.stat} data-wide>
          <label htmlFor="creature-element">Elemento</label>
          <select
            id="creature-element"
            className={styles.select}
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
          wide
        />
      </div>

      <div className={styles.resourceRow}>
        <Choice
          label="Recursos da criatura"
          value={resource}
          options={RESOURCES}
          onChange={(mode: ResourceMode) => set(RESOURCE_MODE_KEY, mode)}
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

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Atributos</h3>
        <div className={styles.attributes}>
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

      <section className={styles.section} aria-label="Ataques">
        <h3 className={styles.sectionTitle}>Ataques</h3>
        {roll && <RollReadout roll={roll} className={styles.roll} />}
        {attacks.map((attack, index) => (
          <div key={attack.id} className={styles.attack}>
            <input
              className={inputClass}
              aria-label={`Nome do ataque ${index + 1}`}
              placeholder="Garras"
              value={attack.name}
              onChange={(event) => changeAttack(index, { name: event.currentTarget.value })}
            />
            <input
              className={inputClass}
              type="number"
              aria-label={`Bônus do ataque ${index + 1}`}
              value={attack.bonus}
              onChange={(event) =>
                changeAttack(index, { bonus: event.currentTarget.valueAsNumber || 0 })
              }
            />
            <input
              className={inputClass}
              aria-label={`Dano do ataque ${index + 1}`}
              placeholder="2d6+4 corte"
              value={attack.damage}
              onChange={(event) => changeAttack(index, { damage: event.currentTarget.value })}
            />
            <span className={styles.attackActions}>
              <button
                type="button"
                className={styles.inkButton}
                onClick={() =>
                  toss({ sides: 20, count: 1, modifier: attack.bonus, label: attack.name })
                }
              >
                Teste
              </button>
              <button
                type="button"
                className={styles.inkButton}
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
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Tirar o ataque ${attack.name}`}
                onClick={() =>
                  onData(
                    writeAttacks(
                      data,
                      attacks.filter((_, at) => at !== index),
                    ),
                  )
                }
              >
                <X aria-hidden="true" />
              </button>
            </span>
          </div>
        ))}
        {parsed && parsed.attacks.length > 0 && (
          <p className={styles.hint}>
            Achei {parsed.attacks.length} ataque(s) no texto de ações.{" "}
            <button
              type="button"
              className={styles.textButton}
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
          className={styles.textButton}
          onClick={() => onData(writeAttacks(data, [...attacks, newAttack()]))}
        >
          <Plus aria-hidden="true" /> Pôr ataque
        </button>
      </section>

      <section className={styles.section} aria-label="Perícias">
        <h3 className={styles.sectionTitle}>Perícias</h3>
        {active.length === 0 && <p className={styles.hint}>Nenhuma perícia anotada.</p>}
        {active.map((skill) => (
          <div key={skill.key} className={styles.skill}>
            <button type="button" className={styles.skillRoll} onClick={() => skillTest(skill)}>
              <Dices aria-hidden="true" />
              {skill.label}
              <span className={styles.attribute}>{skill.attribute}</span>
            </button>
            <select
              className={styles.select}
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
            <input
              className={inputClass}
              type="number"
              aria-label={`Outros bônus em ${skill.label}`}
              value={readNumber(data, `sk_${skill.key}_outros`) ?? 0}
              onChange={(event) =>
                set(`sk_${skill.key}_outros`, event.currentTarget.valueAsNumber || 0)
              }
            />
            <button
              type="button"
              className={styles.iconButton}
              aria-label={`Tirar ${skill.label}`}
              onClick={() => removeSkill(skill)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        ))}
        {inactive.length > 0 && (
          <select
            className={styles.select}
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
