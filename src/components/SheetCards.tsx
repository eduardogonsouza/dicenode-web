import {
  IconBook,
  IconCheck,
  IconLock,
  IconBarbell,
  IconDice5,
  IconPencil,
  IconPlus,
} from "@tabler/icons-react";
import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { Card } from "@/components/Card";
import { Select } from "@/components/FormControls";
import { Button } from "@/components/Button";
import { toastUndo } from "@/components/Toaster";
import { NumberField } from "@/components/NumberField";
import { MAX_ATTRIBUTE, MIN_ATTRIBUTE } from "@/utils/characters/normalize";
import { plural } from "@/utils/format";
import { attributes, skills } from "@/utils/ordem/skills";
import type { CharacterData } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { AttributeKey, OrdemCatalog, SkillSpec } from "@/types/ordem";
import {
  attributeOf,
  attributeTest,
  setSkillAttribute,
  skillAttribute,
  setAttribute,
  setSkillBonus,
  setTraining,
  skillBonus,
  skillTest,
  TRAINING_LEVELS,
} from "@/utils/characters/sheet";
import { AttributeStar } from "@/screens/Wizard/components/AttributeStar";
import styles from "@/styles/characters.module.scss";
import sheet from "@/styles/components.module.scss";
import { RichField } from "@/components/RichField";

export type SheetUpdate = Dispatch<SetStateAction<CharacterData>>;

interface CardProps {
  data: CharacterData;
  onChange: SheetUpdate;
}

export interface EntryLens<T> {
  read: (data: CharacterData) => T[];
  write: (data: CharacterData, entries: T[]) => CharacterData;
}

export function removeWithUndo<T>(
  update: SheetUpdate,
  lens: EntryLens<T>,
  index: number,
  name: string,
) {
  let removed: T | undefined;
  update((current) => {
    const entries = lens.read(current);
    removed = entries[index];
    return lens.write(
      current,
      entries.filter((_, at) => at !== index),
    );
  });
  toastUndo(`${name} saiu da ficha.`, () =>
    update((current) => {
      if (removed === undefined) {
        return current;
      }
      const entries = lens.read(current);
      return lens.write(current, [...entries.slice(0, index), removed, ...entries.slice(index)]);
    }),
  );
}

interface RollingProps extends CardProps {
  onRoll: (request: RollRequest) => void;
}

export type CatalogProps = CardProps & { catalog: OrdemCatalog };

const TRAINING_OPTIONS = TRAINING_LEVELS.map((level) => ({
  value: level,
  label: level === 0 ? "—" : `+${level}`,
}));

export function Empty({ children }: { children: ReactNode }) {
  return <p className={sheet.sheetMuted}>{children}</p>;
}

type AddingWay = "catalog" | "create";

export function useAdding() {
  const [adding, setAdding] = useState<AddingWay | null>(null);
  return {
    creating: adding === "create",
    start: setAdding,
    stop: () => setAdding(null),
    control: (way: AddingWay) => ({
      open: adding === way,
      onOpenChange: (open: boolean) => setAdding(open ? way : null),
    }),
  };
}

export function AddBar({
  catalogLabel,
  createLabel,
  onAdd,
}: {
  catalogLabel: string;
  createLabel: string;
  onAdd: (way: AddingWay) => void;
}) {
  return (
    <div className={styles.charactersAddBar}>
      <Button tone="primary" onClick={() => onAdd("create")}>
        <IconPlus aria-hidden="true" />
        {createLabel}
      </Button>
      <Button tone="secondary" onClick={() => onAdd("catalog")}>
        <IconBook aria-hidden="true" />
        {catalogLabel}
      </Button>
    </div>
  );
}

export function AttributesCard({
  data,
  catalog,
  onChange,
  onRoll,
}: CatalogProps & Pick<RollingProps, "onRoll">) {
  const [editing, setEditing] = useState(false);
  return (
    <Card
      label="Atributos"
      meta={
        <button
          type="button"
          className={styles.charactersAttributeEdit}
          aria-pressed={editing}
          onClick={() => setEditing((value) => !value)}
        >
          {editing ? <IconCheck aria-hidden="true" /> : <IconPencil aria-hidden="true" />}
          {editing ? "Pronto" : "Editar"}
        </button>
      }
    >
      <AttributeStar
        values={data.attributes}
        controls={(key, label, value) =>
          editing ? (
            <NumberField
              aria-label={label}
              className={`${styles.charactersAttributeInput} pointer-coarse:text-[12cqi]`}
              live
              value={data.attributes[key]}
              min={MIN_ATTRIBUTE}
              max={MAX_ATTRIBUTE}
              onFocus={(event) => event.currentTarget.select()}
              onCommit={(value) => onChange(setAttribute(data, key, value, catalog))}
            />
          ) : (
            <button
              type="button"
              className={`${styles.charactersAttributeRoll} pointer-coarse:min-w-11`}
              onClick={() => onRoll(attributeTest(data, key))}
            >
              <span className="visually-hidden">Rolar {label}</span>
              {value}
            </button>
          )
        }
      />
    </Card>
  );
}

export function diceText(data: CharacterData, attribute: AttributeKey) {
  const dice = data.attributes[attribute];
  return `${dice > 0 ? dice : 2}d20`;
}

function SkillMarks({ skill }: { skill: SkillSpec }) {
  return (
    <>
      {skill.trainedOnly && (
        <span className={styles.charactersSkillMark} title="Só pode ser usada com treino">
          <IconLock aria-hidden="true" />
          <span className="visually-hidden">só com treino</span>
        </span>
      )}
      {skill.loadPenalty && (
        <span className={styles.charactersSkillMark} title="Sofre penalidade de carga">
          <IconBarbell aria-hidden="true" />
          <span className="visually-hidden">penalidade de carga</span>
        </span>
      )}
    </>
  );
}

export function SkillsCard({ data, onChange, onRoll }: RollingProps) {
  const [onlyTrained, setOnlyTrained] = useState(false);
  const shown = onlyTrained ? skills.filter((skill) => data.skills[skill.key]) : skills;
  const trainedCount = skills.filter((skill) => (data.skills[skill.key]?.trained ?? 0) > 0).length;
  return (
    <Card label="Perícias" meta={plural(trainedCount, "treinada", "treinadas")}>
      <div className={styles.charactersTableBar}>
        <button
          type="button"
          className={styles.charactersToggle}
          aria-pressed={onlyTrained}
          onClick={() => setOnlyTrained((value) => !value)}
        >
          Só as treinadas
        </button>
        <span className={styles.charactersLegend}>
          <span>
            <IconLock aria-hidden="true" /> só com treino
          </span>
          <span>
            <IconBarbell aria-hidden="true" /> penalidade de carga
          </span>
        </span>
      </div>
      <table
        className={`${styles.charactersTable} pointer-coarse:[&_thead_th:nth-child(2)]:w-[68px] pointer-coarse:[&_thead_th:nth-child(3)]:w-[54px]`}
        data-skills
      >
        <thead>
          <tr>
            <th scope="col">Perícia</th>
            <th scope="col">Treino</th>
            <th scope="col">Outros</th>
            <th scope="col">Total</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((skill) => {
            const entry = data.skills[skill.key] ?? { trained: 0, other: 0 };
            const total = skillBonus(data, skill);
            const attribute = skillAttribute(data, skill);
            const borrowed = attribute !== attributeOf(skill);
            return (
              <tr key={skill.key} data-trained={entry.trained > 0 || undefined}>
                <th scope="row">
                  <span
                    className={`${styles.charactersSkillCell} pointer-coarse:grid max-md:grid max-md:gap-1`}
                  >
                    <button
                      type="button"
                      className={styles.charactersSkillName}
                      title={`Rolar ${skill.label}`}
                      onClick={() => onRoll(skillTest(data, skill))}
                    >
                      <IconDice5 aria-hidden="true" />
                      {skill.label}
                    </button>
                    <span className={styles.charactersSkillFacts}>
                      <select
                        className={`${styles.charactersSkillAttribute} pointer-coarse:h-8 pointer-coarse:min-h-8 pointer-coarse:min-w-11 pointer-coarse:text-center pointer-coarse:text-[12px]`}
                        aria-label={`Atributo de ${skill.label}`}
                        title={
                          borrowed
                            ? `Rolando com outro atributo; o padrão é ${skill.attribute}`
                            : "Trocar o atributo desta perícia"
                        }
                        data-borrowed={borrowed || undefined}
                        value={attribute}
                        onChange={(event) =>
                          onChange(
                            setSkillAttribute(
                              data,
                              skill,
                              event.currentTarget.value as AttributeKey,
                            ),
                          )
                        }
                      >
                        {attributes.map((option) => (
                          <option key={option.key} value={option.key}>
                            {option.short}
                          </option>
                        ))}
                      </select>
                      {diceText(data, attribute)}
                      <SkillMarks skill={skill} />
                    </span>
                  </span>
                </th>
                <td>
                  <Select
                    className={styles.charactersTraining}
                    aria-label={`Treino em ${skill.label}`}
                    value={entry.trained}
                    options={TRAINING_OPTIONS}
                    onChange={(event) =>
                      onChange(setTraining(data, skill.key, Number(event.currentTarget.value)))
                    }
                  />
                </td>
                <td>
                  <NumberField
                    className={styles.charactersBonus}
                    live
                    aria-label={`Outros bônus em ${skill.label}`}
                    value={entry.other}
                    onCommit={(bonus) => onChange(setSkillBonus(data, skill.key, bonus))}
                  />
                </td>
                <td className={styles.charactersSkillTotal}>
                  <span>{total < 0 ? "−" : "+"}</span>
                  {Math.abs(total)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {shown.length === 0 && <Empty>Nenhuma perícia treinada ainda.</Empty>}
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
    <Card label="Descrição">
      <div className={`${styles.charactersIdentity} @max-[721px]/sheet:grid-cols-1`}>
        {fields.map(([key, label]) => (
          <div key={key} className={styles.charactersLabelled}>
            <span>{label}</span>
            <RichField
              label={label}
              value={data.identity[key]}
              onChange={(value) =>
                onChange({ ...data, identity: { ...data.identity, [key]: value } })
              }
            />
          </div>
        ))}
      </div>
    </Card>
  );
}
