import { Dices, Minus, Plus, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Choice } from "@/components/PaperControls";
import { newAttack } from "@/features/bestiary/attacks";
import { attributes, elements, skills } from "@/features/ordem/skills";
import { createId } from "@/lib/id";
import { searchBy } from "@/lib/search";
import type { CharacterData, CharacterVitals } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { OrdemCatalog } from "@/types/ordem";
import {
  adjustVital,
  attackTest,
  carryLimit,
  damageRoll,
  defense,
  inventoryLoad,
  setAttribute,
  setSkillBonus,
  setTraining,
  shownVitals,
  skillBonus,
  skillTest,
  TRAINING_LEVELS,
  VITALS,
} from "./sheet";
import styles from "./Characters.module.css";

export interface CardProps {
  data: CharacterData;
  onChange: (data: CharacterData) => void;
}

interface RollingProps extends CardProps {
  onRoll: (request: RollRequest) => void;
}

const RESOURCES = [
  { value: "pe-san", label: "PE e SAN" },
  { value: "pd", label: "PD" },
] as const;

const STEPS = [-5, -1, 1, 5];

function Card({ title, children, wide }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={styles.sheetCard} data-wide={wide || undefined} aria-label={title}>
      <h2 className={styles.cardTitle}>{title}</h2>
      {children}
    </section>
  );
}

type VitalProps = CardProps & { max: CharacterVitals | null };

export function VitalMeters({ data, max, onChange }: VitalProps) {
  return (
    <div className={styles.vitals}>
      {shownVitals(data).map((key) => {
        const vital = VITALS.find((entry) => entry.key === key);
        const limit = max ? max[key] : null;
        const current = data.vitals[key];
        return (
          <div
            key={key}
            className={styles.vital}
            data-low={limit && current <= limit / 4 ? "" : undefined}
          >
            <span className={styles.vitalLabel} title={vital?.name}>
              {vital?.label}
            </span>
            <span
              className={styles.vitalValue}
              aria-label={`${vital?.name}: ${current}${limit ? ` de ${limit}` : ""}`}
            >
              {current}
              {limit !== null && <small>/{limit}</small>}
            </span>
            <span className={styles.vitalButtons}>
              {STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  aria-label={`${step > 0 ? "Somar" : "Tirar"} ${Math.abs(step)} de ${vital?.label}`}
                  onClick={() => onChange(adjustVital(data, key, step, limit))}
                >
                  {step > 0 ? `+${step}` : `−${Math.abs(step)}`}
                </button>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function VitalsCard({ data, max, onChange }: VitalProps) {
  return (
    <Card title="Vitais">
      <VitalMeters data={data} max={max} onChange={onChange} />
      <div className={styles.cardFoot}>
        <span>
          Defesa <b className={styles.stencil}>{defense(data)}</b>
        </span>
        <Choice
          label="Recursos do agente"
          value={data.resource}
          options={RESOURCES}
          onChange={(resource) => onChange({ ...data, resource })}
        />
      </div>
    </Card>
  );
}

export function AttributesCard({ data, onChange }: CardProps) {
  return (
    <Card title="Atributos">
      <div className={styles.sheetAttributes}>
        {attributes.map((attribute) => (
          <div key={attribute.key} className={styles.sheetAttribute}>
            <span className={styles.attributeShort}>{attribute.short}</span>
            <span className={styles.attributeValue}>{data.attributes[attribute.key]}</span>
            <span className={styles.stepper}>
              <button
                type="button"
                aria-label={`Baixar ${attribute.label}`}
                disabled={data.attributes[attribute.key] <= 0}
                onClick={() =>
                  onChange(setAttribute(data, attribute.key, data.attributes[attribute.key] - 1))
                }
              >
                <Minus aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Subir ${attribute.label}`}
                onClick={() =>
                  onChange(setAttribute(data, attribute.key, data.attributes[attribute.key] + 1))
                }
              >
                <Plus aria-hidden="true" />
              </button>
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function AttacksCard({ data, onChange, onRoll }: RollingProps) {
  const change = (index: number, patch: Partial<CharacterData["attacks"][number]>) =>
    onChange({
      ...data,
      attacks: data.attacks.map((attack, at) => (at === index ? { ...attack, ...patch } : attack)),
    });
  return (
    <Card title="Ataques">
      {data.attacks.length === 0 && <p className={styles.hint}>Nenhum ataque anotado.</p>}
      {data.attacks.map((attack, index) => {
        const damage = damageRoll(attack);
        return (
          <div key={attack.id} className={styles.attackRow}>
            <input
              className={styles.field}
              aria-label={`Ataque ${index + 1}`}
              placeholder="Faca"
              value={attack.name}
              onChange={(event) => change(index, { name: event.currentTarget.value })}
            />
            <input
              className={styles.field}
              type="number"
              aria-label={`Bônus de ${attack.name || "ataque"}`}
              value={attack.bonus}
              onChange={(event) => change(index, { bonus: event.currentTarget.valueAsNumber || 0 })}
            />
            <input
              className={styles.field}
              aria-label={`Dano de ${attack.name || "ataque"}`}
              placeholder="1d4+2 corte"
              value={attack.damage}
              onChange={(event) => change(index, { damage: event.currentTarget.value })}
            />
            <span className={styles.rowButtons}>
              <button
                type="button"
                className={styles.ink}
                onClick={() => onRoll(attackTest(attack))}
              >
                Teste
              </button>
              <button
                type="button"
                className={styles.ink}
                disabled={!damage}
                onClick={() => damage && onRoll(damage)}
              >
                Dano
              </button>
              <button
                type="button"
                className={styles.icon}
                aria-label={`Tirar ${attack.name || "ataque"}`}
                onClick={() =>
                  onChange({ ...data, attacks: data.attacks.filter((_, at) => at !== index) })
                }
              >
                <X aria-hidden="true" />
              </button>
            </span>
          </div>
        );
      })}
      <button
        type="button"
        className={styles.textButton}
        onClick={() => onChange({ ...data, attacks: [...data.attacks, newAttack()] })}
      >
        <Plus aria-hidden="true" /> Pôr ataque
      </button>
    </Card>
  );
}

export function SkillsCard({ data, onChange, onRoll }: RollingProps) {
  const [onlyTrained, setOnlyTrained] = useState(false);
  const shown = onlyTrained ? skills.filter((skill) => data.skills[skill.key]) : skills;
  return (
    <Card title="Perícias">
      <label className={styles.filter}>
        <input
          type="checkbox"
          checked={onlyTrained}
          onChange={(event) => setOnlyTrained(event.currentTarget.checked)}
        />
        Só as treinadas
      </label>
      <ul className={styles.skillList}>
        {shown.map((skill) => {
          const entry = data.skills[skill.key] ?? { trained: 0, other: 0 };
          const total = skillBonus(data, skill);
          return (
            <li
              key={skill.key}
              className={styles.skillRow}
              data-trained={entry.trained > 0 || undefined}
            >
              <button
                type="button"
                className={styles.skillName}
                onClick={() => onRoll(skillTest(data, skill))}
              >
                <Dices aria-hidden="true" />
                {skill.label}
                <small>{skill.attribute}</small>
              </button>
              <select
                className={styles.training}
                aria-label={`Treino em ${skill.label}`}
                value={entry.trained}
                onChange={(event) =>
                  onChange(setTraining(data, skill.key, Number(event.currentTarget.value)))
                }
              >
                {TRAINING_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level === 0 ? "—" : `+${level}`}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className={styles.bonus}
                aria-label={`Outros bônus em ${skill.label}`}
                value={entry.other}
                onChange={(event) =>
                  onChange(setSkillBonus(data, skill.key, event.currentTarget.valueAsNumber || 0))
                }
              />
              <span className={styles.skillTotal}>{total >= 0 ? `+${total}` : total}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function PowersCard({ data, catalog, onChange }: CardProps & { catalog: OrdemCatalog }) {
  const [query, setQuery] = useState("");
  const owned = new Set(data.powers.map((power) => power.id));
  const options = query.trim()
    ? searchBy(
        catalog.powers.filter(
          (power) =>
            !owned.has(power.id) && (power.classId === null || power.classId === data.klass?.id),
        ),
        query,
        ["name"],
      ).slice(0, 6)
    : [];
  return (
    <Card title="Poderes">
      {data.powers.length === 0 && <p className={styles.hint}>Nenhum poder ainda.</p>}
      <ul className={styles.refList}>
        {data.powers.map((power) => (
          <li key={power.id}>
            <div>
              <b>{power.label}</b>
              <p>{catalog.findPower(power.id)?.description}</p>
            </div>
            <button
              type="button"
              className={styles.icon}
              aria-label={`Tirar ${power.label}`}
              onClick={() =>
                onChange({ ...data, powers: data.powers.filter((entry) => entry.id !== power.id) })
              }
            >
              <X aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <input
        type="search"
        className={styles.field}
        aria-label="Procurar poder no catálogo"
        placeholder="Procurar poder no catálogo…"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />
      {options.map((power) => (
        <button
          key={power.id}
          type="button"
          className={styles.pick}
          onClick={() => {
            onChange({ ...data, powers: [...data.powers, { id: power.id, label: power.name }] });
            setQuery("");
          }}
        >
          <b>{power.name}</b>
          <span>{power.prerequisites || power.kind}</span>
        </button>
      ))}
    </Card>
  );
}

export function RitualsCard({ data, onChange }: CardProps) {
  const [name, setName] = useState("");
  const [element, setElement] = useState(elements[0]?.value ?? "");
  return (
    <Card title="Rituais">
      {data.rituals.length === 0 && <p className={styles.hint}>Nenhum ritual conhecido.</p>}
      <ul className={styles.refList}>
        {data.rituals.map((ritual) => {
          const element = elements.find((entry) => ritual.id.startsWith(`${entry.value}:`));
          const label = ritual.label;
          return (
            <li key={ritual.id}>
              <div>
                <b>{label}</b>
                {element && (
                  <span className={styles.element} style={{ color: element.color }}>
                    {element.label}
                  </span>
                )}
              </div>
              <button
                type="button"
                className={styles.icon}
                aria-label={`Esquecer ${label}`}
                onClick={() =>
                  onChange({
                    ...data,
                    rituals: data.rituals.filter((entry) => entry.id !== ritual.id),
                  })
                }
              >
                <X aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className={styles.inline}
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) {
            return;
          }
          onChange({
            ...data,
            rituals: [
              ...data.rituals,
              { id: `${element}:${createId("ritual")}`, label: name.trim() },
            ],
          });
          setName("");
        }}
      >
        <input
          className={styles.field}
          aria-label="Nome do ritual"
          placeholder="Nome do ritual"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <select
          className={styles.field}
          aria-label="Elemento do ritual"
          value={element}
          onChange={(event) => setElement(event.currentTarget.value)}
        >
          {elements.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
        </select>
        <button type="submit" className={styles.ink}>
          Pôr
        </button>
      </form>
    </Card>
  );
}

export function InventoryCard({ data, onChange }: CardProps) {
  const [name, setName] = useState("");
  const inventory = data.inventory;
  const load = inventoryLoad(data);
  const limit = carryLimit(data);
  const setItems = (items: CharacterData["inventory"]["items"]) =>
    onChange({ ...data, inventory: { ...inventory, items } });
  return (
    <Card title="Inventário">
      <div className={styles.funds}>
        <label>
          Crédito
          <input
            type="number"
            className={styles.field}
            value={inventory.credit}
            min={0}
            onChange={(event) =>
              onChange({
                ...data,
                inventory: {
                  ...inventory,
                  credit: Math.max(0, event.currentTarget.valueAsNumber || 0),
                },
              })
            }
          />
        </label>
        <label>
          Prestígio
          <input
            type="number"
            className={styles.field}
            value={inventory.prestige}
            min={0}
            onChange={(event) =>
              onChange({
                ...data,
                inventory: {
                  ...inventory,
                  prestige: Math.max(0, event.currentTarget.valueAsNumber || 0),
                },
              })
            }
          />
        </label>
        <span className={styles.load} data-over={load > limit || undefined}>
          Carga <b className={styles.stencil}>{load}</b>/{limit}
        </span>
      </div>
      <ul className={styles.items}>
        {inventory.items.map((item, index) => (
          <li key={item.uid}>
            <input
              className={styles.field}
              aria-label={`Item ${index + 1}`}
              value={item.name}
              onChange={(event) =>
                setItems(
                  inventory.items.map((entry, at) =>
                    at === index ? { ...entry, name: event.currentTarget.value } : entry,
                  ),
                )
              }
            />
            <input
              type="number"
              className={styles.field}
              aria-label={`Espaços de ${item.name}`}
              value={item.slots}
              min={0}
              onChange={(event) =>
                setItems(
                  inventory.items.map((entry, at) =>
                    at === index
                      ? { ...entry, slots: Math.max(0, event.currentTarget.valueAsNumber || 0) }
                      : entry,
                  ),
                )
              }
            />
            <input
              type="number"
              className={styles.field}
              aria-label={`Quantidade de ${item.name}`}
              value={item.quantity}
              min={1}
              onChange={(event) =>
                setItems(
                  inventory.items.map((entry, at) =>
                    at === index
                      ? { ...entry, quantity: Math.max(1, event.currentTarget.valueAsNumber || 1) }
                      : entry,
                  ),
                )
              }
            />
            <button
              type="button"
              className={styles.icon}
              aria-label={`Tirar ${item.name}`}
              onClick={() => setItems(inventory.items.filter((_, at) => at !== index))}
            >
              <X aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {inventory.items.length > 0 && <p className={styles.legend}>nome · espaços · quantidade</p>}
      <form
        className={styles.inline}
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) {
            setItems([
              ...inventory.items,
              {
                uid: createId("item"),
                source: { kind: "free" },
                name: name.trim(),
                slots: 1,
                quantity: 1,
                category: "",
                notes: "",
                equipped: false,
              },
            ]);
            setName("");
          }
        }}
      >
        <input
          className={styles.field}
          aria-label="Novo item"
          placeholder="Novo item"
          value={name}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <button type="submit" className={styles.ink}>
          Pôr
        </button>
      </form>
    </Card>
  );
}

export function IdentityCard({ data, onChange }: CardProps) {
  const fields = [
    ["appearance", "Aparência"],
    ["personality", "Personalidade"],
    ["background", "Histórico"],
    ["objective", "Objetivo"],
  ] as const;
  return (
    <Card title="Identidade" wide>
      <div className={styles.identity}>
        {fields.map(([key, label]) => (
          <label key={key} className={styles.labelled}>
            <span>{label}</span>
            <textarea
              className={styles.textarea}
              rows={3}
              value={data.identity[key]}
              onChange={(event) =>
                onChange({
                  ...data,
                  identity: { ...data.identity, [key]: event.currentTarget.value },
                })
              }
            />
          </label>
        ))}
      </div>
    </Card>
  );
}
