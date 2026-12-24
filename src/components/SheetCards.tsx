import {
  IconBook,
  IconCheck,
  IconLock,
  IconBarbell,
  IconDice5,
  IconPencil,
  IconPlus,
  type Icon,
} from "@tabler/icons-react";
import { useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { Card } from "@/components/Card";
import { Select } from "@/components/FormControls";
import { Button } from "@/components/Button";
import { SmallButton } from "@/components/SmallButton";
import { toastUndo } from "@/components/Toaster";
import { NumberField } from "@/components/NumberField";
import { MAX_ATTRIBUTE, MIN_ATTRIBUTE } from "@/utils/characters/normalize";
import { SearchField } from "@/components/SearchField";
import { Choice } from "@/components/PaperControls";
import { formatModifier } from "@/utils/dice/dice";
import { searchBy } from "@/utils/search";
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
import { TextButton } from "@/components/TextButton";
import { setRollTipSeen, useRollTipSeen } from "@/utils/characters/rollTip";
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
  return (
    <p className="m-0 max-w-[64ch] [font:500_var(--text-lg)/1.5_var(--font-sans)] text-muted">
      {children}
    </p>
  );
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
    <div className="flex flex-wrap gap-2 pb-1">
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

function EditToggle({ editing, onToggle }: { editing: boolean; onToggle: () => void }) {
  return (
    <SmallButton aria-pressed={editing} onClick={onToggle}>
      {editing ? <IconCheck aria-hidden="true" /> : <IconPencil aria-hidden="true" />}
      {editing ? "Pronto" : "Editar"}
    </SmallButton>
  );
}

export function AttributesCard({
  data,
  catalog,
  onChange,
  onRoll,
  tip,
}: CatalogProps & Pick<RollingProps, "onRoll"> & { tip: boolean }) {
  const [editing, setEditing] = useState(false);
  const tipSeen = useRollTipSeen();
  return (
    <Card
      label="Atributos"
      meta={<EditToggle editing={editing} onToggle={() => setEditing((value) => !value)} />}
    >
      {tip && !tipSeen && (
        <p className="flex items-center justify-between gap-3 m-0 px-3 py-2 [font:500_var(--text-md)/1.4_var(--font-sans)] text-text bg-raised border border-line-strong rounded-md">
          Toque num atributo para rolar.
          <TextButton onClick={() => setRollTipSeen(true)}>Entendi</TextButton>
        </p>
      )}
      <AttributeStar
        values={data.attributes}
        controls={(key, label, value) =>
          editing ? (
            <NumberField
              aria-label={label}
              className="block w-[10cqi] h-[12.5cqi] min-h-0 mb-[0.6cqi] p-0 [font:400_var(--text-attribute)/12.5cqi_var(--font-stencil)] pointer-coarse:text-[length:var(--text-attribute)]! text-center text-text bg-transparent border-0 border-b-[1.5px] border-dashed border-line shadow-none cursor-text focus:bg-bg focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 focus-visible:border-b-transparent"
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
              className="grid place-items-center w-auto min-w-[11cqi] pointer-coarse:min-w-11 min-h-11 mb-[0.6cqi] px-[1cqi] py-0 text-text bg-transparent border-0 shadow-none cursor-pointer rounded-sm enabled:hover:bg-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 disabled:cursor-default"
              onClick={() => onRoll(attributeTest(data, key))}
            >
              <span className="sr-only">Rolar {label}</span>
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

function SkillMark({ icon: Glyph, title, text }: { icon: Icon; title: string; text: string }) {
  return (
    <span className="inline-flex text-muted" title={title}>
      <Glyph className="flex-none size-4" aria-hidden="true" />
      <span className="sr-only">{text}</span>
    </span>
  );
}

function SkillMarks({ skill }: { skill: SkillSpec }) {
  return (
    <>
      {skill.trainedOnly && (
        <SkillMark icon={IconLock} title="Só pode ser usada com treino" text="só com treino" />
      )}
      {skill.loadPenalty && (
        <SkillMark
          icon={IconBarbell}
          title="Sofre penalidade de carga"
          text="penalidade de carga"
        />
      )}
    </>
  );
}

type SkillScope = "trained" | "all";

const SKILL_SCOPES = [
  { value: "trained", label: "Treinadas" },
  { value: "all", label: "Todas" },
] as const;

interface SkillsCardProps extends RollingProps {
  bonus: number;
  momentBonus?: ReactNode;
}

export function SkillsCard({ data, onChange, onRoll, bonus, momentBonus }: SkillsCardProps) {
  const trained = skills.filter((skill) => (data.skills[skill.key]?.trained ?? 0) > 0);
  const [scope, setScope] = useState<SkillScope>(trained.length > 0 ? "trained" : "all");
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const onlyTrained = scope === "trained" && !editing && !query.trim();
  const shown = searchBy(onlyTrained ? trained : skills, query, ["label"]);
  const half = Math.ceil(shown.length / 2);
  return (
    <Card
      label="Perícias"
      meta={<EditToggle editing={editing} onToggle={() => setEditing((value) => !value)} />}
    >
      <div className="grid grid-cols-1 gap-2 -mb-0.5">
        <div className="flex flex-wrap items-center gap-2 [&_[role=group]]:flex-none [&_[role=group]>button]:min-h-8 pointer-coarse:[&_[role=group]>button]:min-h-11 [&_[role=group]>button]:text-[length:var(--text-md)] [&_[role=group]>button]:leading-[1.35]">
          <SearchField
            className="flex-[1_1_150px]"
            icon
            label="Procurar perícia"
            placeholder="Procurar perícia"
            value={query}
            onChange={setQuery}
          />
          {!editing && (
            <Choice
              label="Mostrar perícias"
              value={scope}
              options={SKILL_SCOPES}
              onChange={setScope}
            />
          )}
        </div>
        {editing ? (
          <span className="grid gap-1 m-0 [font:400_var(--text-xs)/1_var(--font-sans)] text-muted">
            <span className="flex items-center gap-[5px]">
              <IconLock className="flex-none size-4" aria-hidden="true" /> só com treino
            </span>
            <span className="flex items-center gap-[5px]">
              <IconBarbell className="flex-none size-4" aria-hidden="true" /> penalidade de carga
            </span>
          </span>
        ) : (
          momentBonus
        )}
      </div>
      {editing ? (
        <div className="@container/skills" data-skills>
          <div className="grid items-start gap-x-8 @min-[640px]/skills:grid-cols-2">
            <SkillTable
              skills={shown.slice(0, half)}
              data={data}
              onChange={onChange}
              onRoll={onRoll}
            />
            {shown.length > half && (
              <SkillTable
                continued
                skills={shown.slice(half)}
                data={data}
                onChange={onChange}
                onRoll={onRoll}
              />
            )}
          </div>
        </div>
      ) : (
        shown.length > 0 && <SkillList skills={shown} data={data} bonus={bonus} onRoll={onRoll} />
      )}
      {shown.length === 0 && (
        <Empty>
          {query.trim() ? "Nenhuma perícia tem esse nome." : "Nenhuma perícia treinada ainda."}
        </Empty>
      )}
    </Card>
  );
}

function SkillList({
  skills: shown,
  data,
  bonus,
  onRoll,
}: {
  skills: readonly SkillSpec[];
  data: CharacterData;
  bonus: number;
  onRoll: (request: RollRequest) => void;
}) {
  return (
    <ul className="m-0 p-0 list-none grid" aria-label="Perícias">
      {shown.map((skill) => {
        const isTrained = (data.skills[skill.key]?.trained ?? 0) > 0;
        const attribute = skillAttribute(data, skill);
        return (
          <li key={skill.key} className="border-line not-first:border-t">
            <button
              type="button"
              className="flex items-center gap-2.5 w-full min-h-[46px] py-0 px-1.5 text-left text-text bg-transparent border-0 [font-family:var(--font-sans)] text-[length:var(--text-md)] leading-[1.35] font-medium rounded-sm enabled:hover:bg-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2"
              title={`Rolar ${skill.label}`}
              data-trained={isTrained || undefined}
              onClick={() => onRoll(skillTest(data, skill))}
            >
              <IconDice5 className="flex-none size-[18px] text-muted" aria-hidden="true" />
              <span className="flex-1 min-w-0 wrap-anywhere text-[length:var(--text-lg)] not-in-data-trained:font-medium in-data-trained:font-bold">
                {skill.label}
                {skill.trainedOnly && !isTrained && (
                  <small className="block text-[length:var(--text-xs)] font-normal text-muted">
                    só com treino
                  </small>
                )}
              </span>{" "}
              <span className="flex-none min-w-9 py-[3px] text-center text-[length:var(--text-xs)] font-semibold text-muted border border-line rounded-[var(--radius-xs)]">
                {attributes.find((entry) => entry.key === attribute)?.short}
              </span>{" "}
              <span className="flex-none min-w-[34px] text-[length:var(--text-sm)] text-muted">
                {diceText(data, attribute)}
              </span>{" "}
              <b
                className="flex-none min-w-9 [font-family:var(--font-stencil)] text-[19px] font-normal leading-none text-right whitespace-nowrap data-boosted:text-brand-ink not-data-boosted:not-in-data-trained:text-muted"
                data-boosted={bonus !== 0 || undefined}
              >
                {formatModifier(skillBonus(data, skill) + bonus)}
              </b>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function SkillTable({
  skills: shown,
  continued = false,
  data,
  onChange,
  onRoll,
}: RollingProps & { skills: readonly SkillSpec[]; continued?: boolean }) {
  return (
    <table className="w-full table-fixed border-collapse [font-family:var(--font-sans)] text-[length:var(--text-sm)] font-normal leading-[1.3] tabular-nums [&_:is(th,td):not(:first-child)]:pl-1 [&_:is(th,td):not(:last-child)]:pr-1 [&_:is(th,td)]:align-middle [&_:is(th,td)]:border-b [&_tbody_:is(th,td)]:border-line [&_:is(th,td):first-child]:pl-0 [&_:is(th,td):last-child]:pr-0 [&_:is(th,td):not(:last-child)]:text-left [&_:is(th,td):last-child]:text-right [&_thead_th]:pt-[3px] [&_thead_th]:pb-[5px] [&_thead_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_thead_th]:whitespace-nowrap [&_thead_th]:text-muted [&_thead_th]:border-line-strong [&_tbody_th]:font-bold [&_tbody_:is(th,td)]:py-1.5">
      <colgroup>
        <col />
        <col className="w-[62px] pointer-coarse:w-[68px]" />
        <col className="w-[50px] pointer-coarse:w-[54px]" />
        <col className="w-[42px]" />
      </colgroup>
      <thead
        className="data-continued:@max-[640px]/skills:hidden"
        data-continued={continued || undefined}
      >
        <tr>
          <th scope="col">Perícia</th>
          <th scope="col">Treino</th>
          <th scope="col">Outros</th>
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {shown.map((skill) => (
          <SkillRow key={skill.key} skill={skill} data={data} onChange={onChange} onRoll={onRoll} />
        ))}
      </tbody>
    </table>
  );
}

function SkillRow({ skill, data, onChange, onRoll }: RollingProps & { skill: SkillSpec }) {
  const entry = data.skills[skill.key] ?? { trained: 0, other: 0 };
  const total = skillBonus(data, skill);
  const attribute = skillAttribute(data, skill);
  const borrowed = attribute !== attributeOf(skill);
  return (
    <tr data-trained={entry.trained > 0 || undefined}>
      <th scope="row">
        <span className="flex min-w-0 flex-wrap md:pointer-coarse:grid max-md:grid max-md:gap-1">
          <button
            type="button"
            className="flex items-center gap-1.5 min-w-0 max-w-full p-0 [font:400_var(--text-md)/1.2_var(--font-sans)] in-data-trained:font-bold text-left text-text bg-transparent border-0 [&_svg]:flex-none [&_svg]:size-5 not-hover:[&_svg]:text-muted hover:[&_svg]:text-text focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
            title={`Rolar ${skill.label}`}
            onClick={() => onRoll(skillTest(data, skill))}
          >
            <IconDice5 aria-hidden="true" />
            {skill.label}
          </button>
          <span className="flex items-center gap-1.5 pl-[15px] [font:400_var(--text-xs)/1_var(--font-sans)] whitespace-nowrap text-muted">
            <select
              className="flex-none h-[22px] py-0 px-1 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted bg-transparent bg-none border border-line rounded-sm cursor-pointer not-data-borrowed:hover:text-text not-data-borrowed:hover:border-line-strong data-borrowed:text-text data-borrowed:bg-raised data-borrowed:border-line-strong focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-1 pointer-coarse:h-8 pointer-coarse:min-h-8 pointer-coarse:min-w-11 pointer-coarse:text-center pointer-coarse:text-[length:var(--text-xs)]!"
              aria-label={`Atributo de ${skill.label}`}
              title={
                borrowed
                  ? `Rolando com outro atributo; o padrão é ${skill.attribute}`
                  : "Trocar o atributo desta perícia"
              }
              data-borrowed={borrowed || undefined}
              value={attribute}
              onChange={(event) =>
                onChange(setSkillAttribute(data, skill, event.currentTarget.value as AttributeKey))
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
          className="w-full h-[30px] min-w-0 text-[length:var(--text-md)] [--field-height:30px] py-0 pr-4 pl-1 text-center [text-align-last:center] [background-position:right_9px_center,right_4px_center]"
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
          className="w-full h-[30px] min-w-0 text-[length:var(--text-md)] text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0"
          live
          aria-label={`Outros bônus em ${skill.label}`}
          value={entry.other}
          onCommit={(bonus) => onChange(setSkillBonus(data, skill.key, bonus))}
        />
      </td>
      <td className="[font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-none whitespace-nowrap not-in-data-trained:text-muted">
        <span className="[font:700_var(--text-sm)/1_var(--font-sans)]">
          {total < 0 ? "−" : "+"}
        </span>
        {Math.abs(total)}
      </td>
    </tr>
  );
}

export function IdentityCard({ data, onChange }: CardProps) {
  const fields = [
    ["appearance", "Aparência"],
    ["personality", "Personalidade"],
    ["background", "Histórico"],
    ["objective", "Objetivo"],
    ["notes", "Anotações"],
  ] as const;
  return (
    <Card label="Descrição">
      <div className="grid grid-cols-2 gap-y-[22px] gap-x-[18px] @max-[721px]/sheet:grid-cols-1">
        {fields.map(([key, label]) => (
          <div
            key={key}
            className="grid content-start gap-1.5 data-wide:col-span-full"
            data-wide={key === "notes" || undefined}
          >
            <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
              {label}
            </span>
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
