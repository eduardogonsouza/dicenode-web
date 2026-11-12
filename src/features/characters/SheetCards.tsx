import { IconBook, IconDice5, IconLock, IconPlus, IconBarbell } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { NumberField } from "@/components/NumberField";
import { Stepper } from "@/components/Stepper";
import { proficiencyLabel } from "@/features/catalog/details";
import { attributes, skills } from "@/features/ordem/skills";
import type { CharacterData } from "@/types/character";
import type { RollRequest } from "@/types/dice";
import type { AttributeKey, OrdemCatalog, SkillSpec } from "@/types/ordem";
import {
  attributeOf,
  setSkillAttribute,
  skillAttribute,
  setAttribute,
  setSkillBonus,
  setTraining,
  skillBonus,
  skillTest,
  TRAINING_LEVELS,
} from "./sheet";
import styles from "./characters.module.scss";

export interface CardProps {
  data: CharacterData;
  onChange: (data: CharacterData) => void;
}

export interface RollingProps extends CardProps {
  onRoll: (request: RollRequest) => void;
}

export type CatalogProps = CardProps & { catalog: OrdemCatalog };

const signed = (value: number) => (value >= 0 ? `+${value}` : String(value));

export function Card({
  title,
  children,
  meta,
}: {
  title: string;
  children: ReactNode;
  meta?: ReactNode;
}) {
  return (
    <section className={styles.charactersSheetCard} aria-label={title}>
      <h2 className={styles.charactersCardTitle}>
        {title}
        {meta && <span className={styles.charactersCardMeta}>{meta}</span>}
      </h2>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className={styles.charactersHint}>{children}</p>;
}

type AddingWay = "catalog" | "create";

export function useAdding() {
  const [adding, setAdding] = useState<AddingWay | null>(null);
  return {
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
      <Button tone="ink" onClick={() => onAdd("catalog")}>
        <IconBook aria-hidden="true" />
        {catalogLabel}
      </Button>
      <Button tone="outline" onClick={() => onAdd("create")}>
        <IconPlus aria-hidden="true" />
        {createLabel}
      </Button>
    </div>
  );
}

export function AttributesCard({ data, catalog, onChange }: CatalogProps) {
  return (
    <Card title="Atributos">
      <div className={styles.charactersPentagon}>
        <svg
          className={styles.charactersPentagonLines}
          viewBox="0 0 300 300"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="150,50 250,150 250,250 50,250 50,150" />
          <path d="M150 50 L150 150 M50 150 L150 150 M250 150 L150 150 M50 250 L150 150 M250 250 L150 150" />
        </svg>
        {attributes.map((attribute) => (
          <div
            key={attribute.key}
            className={styles.charactersSheetAttribute}
            style={{ gridArea: attribute.key }}
          >
            <span className={styles.charactersAttributeShort}>{attribute.short}</span>
            <span className={styles.charactersAttributeValue}>
              {data.attributes[attribute.key]}
            </span>
            <span className={styles.charactersAttributeName}>{attribute.label}</span>
            <Stepper
              label={attribute.label}
              canLower={data.attributes[attribute.key] > 0}
              onLower={() =>
                onChange(
                  setAttribute(data, attribute.key, data.attributes[attribute.key] - 1, catalog),
                )
              }
              onRaise={() =>
                onChange(
                  setAttribute(data, attribute.key, data.attributes[attribute.key] + 1, catalog),
                )
              }
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

function diceText(data: CharacterData, attribute: AttributeKey) {
  const dice = data.attributes[attribute];
  return dice > 0 ? `${dice}d20` : "2d20 pior";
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
    <Card title="Perícias" meta={`${trainedCount} treinadas`}>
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
          <IconLock aria-hidden="true" /> só com treino
          <IconBarbell aria-hidden="true" /> penalidade de carga
        </span>
      </div>
      <table className={styles.charactersTable} data-skills>
        <thead>
          <tr>
            <th scope="col">Perícia</th>
            <th scope="col">Dados</th>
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
                  <span className={styles.charactersSkillCell}>
                    <button
                      type="button"
                      className={styles.charactersSkillName}
                      title={`Rolar ${skill.label}`}
                      onClick={() => onRoll(skillTest(data, skill))}
                    >
                      <IconDice5 aria-hidden="true" />
                      {skill.label}
                      <SkillMarks skill={skill} />
                    </button>
                    <select
                      className={styles.charactersSkillAttribute}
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
                          setSkillAttribute(data, skill, event.currentTarget.value as AttributeKey),
                        )
                      }
                    >
                      {attributes.map((option) => (
                        <option key={option.key} value={option.key}>
                          {option.short}
                        </option>
                      ))}
                    </select>
                  </span>
                </th>
                <td className={styles.charactersDice}>{diceText(data, attribute)}</td>
                <td>
                  <select
                    className={styles.charactersTraining}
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
                <td className={styles.charactersSkillTotal}>{signed(total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {shown.length === 0 && <Empty>Nenhuma perícia treinada ainda.</Empty>}
    </Card>
  );
}

export function ProficienciesCard({ data, catalog }: CatalogProps) {
  const klass = catalog.findClass(data.klass?.id);
  if (!klass) {
    return null;
  }
  return (
    <Card title="Proficiências" meta="o que a classe sabe usar">
      <ul className={styles.charactersTags}>
        {klass.proficiencies.map((key) => (
          <li key={key}>{proficiencyLabel(key)}</li>
        ))}
      </ul>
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
    <Card title="Descrição">
      <div className={styles.charactersIdentity}>
        {fields.map(([key, label]) => (
          <label key={key} className={styles.charactersLabelled}>
            <span>{label}</span>
            <textarea
              className={styles.charactersTextarea}
              rows={4}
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
