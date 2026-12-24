import { ATTRIBUTE_INPUT, LABELLED } from "@/components/sheetClasses";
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
import { PANEL_LIST, PANEL_MUTED } from "@/components/panelClasses";
import { TextButton } from "@/components/TextButton";
import { setRollTipSeen, useRollTipSeen } from "@/utils/characters/rollTip";
import { RichField } from "@/components/RichField";

const EDIT_TOGGLE = [
  "h-[26px] px-[9px] py-0 [font:600_var(--text-xs)/1_var(--font-sans)] text-text bg-transparent border",
  "border-line-strong not-aria-pressed:hover:bg-hover aria-pressed:not-hover:bg-brand-soft",
  "aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] aria-pressed:hover:bg-[#b026ff40]",
  "inline-flex items-center gap-[5px] rounded-md [&_svg]:size-3.5",
].join(" ");

const ADD_BAR = "flex flex-wrap gap-2 pb-1";

const ATTRIBUTE_ROLL = [
  "grid place-items-center w-auto min-w-[11cqi] min-h-11 mb-[0.6cqi] px-[1cqi] py-0 text-text bg-transparent",
  "border-0 shadow-none cursor-pointer rounded-sm enabled:hover:bg-hover focus-visible:outline-solid",
  "focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 disabled:cursor-default",
  "pointer-coarse:min-w-11",
].join(" ");

const SKILL_MARK = "inline-flex text-muted [&_svg]:flex-none [&_svg]:size-4";

const SKILL_LIST = `${PANEL_LIST} grid`;

const SKILL_ITEM = "border-line not-first:border-t";

const SKILL_ROLL = [
  "grid grid-cols-[18px_minmax(0,1fr)_auto_34px_40px] items-center gap-2.5 w-full min-h-11 px-1.5 py-1",
  "text-left text-text bg-transparent border-0 rounded-sm enabled:hover:bg-hover",
  "[&>svg]:size-[18px] [&>svg]:text-muted focus-visible:outline-solid focus-visible:outline-2",
  "focus-visible:outline-brand focus-visible:-outline-offset-2",
].join(" ");

const SKILL_ROLL_NAME = [
  "min-w-0 wrap-anywhere text-[length:var(--text-md)] leading-[1.25] font-medium in-data-trained:font-bold",
  "[&_small]:block [&_small]:text-[length:var(--text-xs)] [&_small]:font-normal [&_small]:text-muted",
].join(" ");

const SKILL_ROLL_FACT = "[font:600_var(--text-xs)/1_var(--font-sans)] text-muted";

const SKILL_ROLL_TOTAL = [
  "[font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-none text-right",
  "whitespace-nowrap data-boosted:text-brand-ink not-data-boosted:not-in-data-trained:text-muted",
].join(" ");

const LEGEND = [
  "grid gap-1 m-0 [font:400_var(--text-xs)/1_var(--font-sans)] text-muted [&_span]:flex [&_span]:items-center",
  "[&_span]:gap-[5px] [&_svg]:flex-none [&_svg]:size-4",
].join(" ");

const TABLE = [
  "w-full table-fixed border-collapse [font-family:var(--font-sans)] text-[length:var(--text-sm)] font-normal leading-[1.3] tabular-nums",
  "[&_:is(th,td):not(:first-child)]:pl-1 [&_:is(th,td):not(:last-child)]:pr-1 [&_:is(th,td)]:align-middle [&_:is(th,td)]:border-b [&_tbody_:is(th,td)]:border-line",
  "[&_:is(th,td):first-child]:pl-0 [&_:is(th,td):last-child]:pr-0 [&_:is(th,td):not(:last-child)]:text-left",
  "[&_:is(th,td):last-child]:text-right [&_thead_th]:pt-[3px] [&_thead_th]:pb-[5px]",
  "[&_thead_th]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&_thead_th]:whitespace-nowrap",
  "[&_thead_th]:text-muted [&_thead_th]:border-line-strong [&_tbody_th]:font-bold [&_tbody_:is(th,td)]:py-1.5",
].join(" ");

const SKILL_COLUMNS =
  "@container/skills [&>div]:grid [&>div]:items-start [&>div]:gap-x-8 @min-[640px]/skills:[&>div]:grid-cols-2";

const SECOND_HEAD = "@max-[640px]/skills:hidden";

const TIP =
  "flex items-center justify-between gap-3 m-0 px-3 py-2 [font:500_var(--text-md)/1.4_var(--font-sans)] text-text bg-raised border border-line-strong rounded-md";

const TRAINING_HEADING = "w-[62px] pointer-coarse:w-[68px]";

const BONUS_HEADING = "w-[50px] pointer-coarse:w-[54px]";

const TOTAL_HEADING = "w-[42px]";

const SKILL_CELL = "flex min-w-0 flex-wrap md:pointer-coarse:grid max-md:grid max-md:gap-1";

const SKILL_NAME = [
  "flex items-center gap-1.5 min-w-0 max-w-full p-0 [font:400_var(--text-md)/1.2_var(--font-sans)]",
  "in-data-trained:font-bold text-left text-text bg-transparent border-0 [&_svg]:flex-none [&_svg]:size-5",
  "[&_svg]:text-muted hover:[&_svg]:text-text focus-visible:outline-solid focus-visible:outline-2",
  "focus-visible:outline-brand focus-visible:outline-offset-2",
].join(" ");

const SKILL_FACTS = [
  "flex items-center gap-1.5 pl-[15px] [font:400_var(--text-xs)/1_var(--font-sans)] whitespace-nowrap",
  "text-muted",
].join(" ");

const SKILL_ATTRIBUTE = [
  "flex-none h-[22px] py-0 px-1 [font:600_var(--text-xs)/1_var(--font-sans)] text-muted",
  "bg-transparent bg-none border border-line rounded-sm cursor-pointer not-data-borrowed:hover:text-text",
  "not-data-borrowed:hover:border-line-strong data-borrowed:text-text data-borrowed:bg-raised",
  "data-borrowed:border-line-strong focus-visible:outline-solid focus-visible:outline-2",
  "focus-visible:outline-brand focus-visible:outline-offset-1 pointer-coarse:h-8 pointer-coarse:min-h-8",
  "pointer-coarse:min-w-11 pointer-coarse:text-center pointer-coarse:text-[length:var(--text-xs)]!",
].join(" ");

const TRAINING = [
  "w-full h-[30px] min-w-0 text-[length:var(--text-md)] [--field-height:30px] py-0 pr-4 pl-1 text-center",
  "[text-align-last:center] [background-position:right_9px_center,right_4px_center]",
].join(" ");

const BONUS = [
  "w-full h-[30px] min-w-0 text-[length:var(--text-md)] text-center [appearance:textfield]",
  "[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0",
  "[&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0",
].join(" ");

const SKILL_TOTAL = [
  "[font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-none whitespace-nowrap not-in-data-trained:text-muted",
  "[&_span]:[font:700_var(--text-sm)/1_var(--font-sans)]",
].join(" ");

const IDENTITY =
  "grid grid-cols-2 gap-y-[22px] gap-x-[18px] *:data-wide:col-span-full @max-[721px]/sheet:grid-cols-1";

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
  return <p className={PANEL_MUTED}>{children}</p>;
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
    <div className={ADD_BAR}>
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
    <button type="button" className={EDIT_TOGGLE} aria-pressed={editing} onClick={onToggle}>
      {editing ? <IconCheck aria-hidden="true" /> : <IconPencil aria-hidden="true" />}
      {editing ? "Pronto" : "Editar"}
    </button>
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
        <p className={TIP}>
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
              className={ATTRIBUTE_INPUT}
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
              className={ATTRIBUTE_ROLL}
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

function SkillMarks({ skill }: { skill: SkillSpec }) {
  return (
    <>
      {skill.trainedOnly && (
        <span className={SKILL_MARK} title="Só pode ser usada com treino">
          <IconLock aria-hidden="true" />
          <span className="sr-only">só com treino</span>
        </span>
      )}
      {skill.loadPenalty && (
        <span className={SKILL_MARK} title="Sofre penalidade de carga">
          <IconBarbell aria-hidden="true" />
          <span className="sr-only">penalidade de carga</span>
        </span>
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
      <SearchField
        label="Procurar perícia"
        placeholder="Procurar perícia…"
        value={query}
        onChange={setQuery}
      />
      {editing ? (
        <span className={LEGEND}>
          <span>
            <IconLock aria-hidden="true" /> só com treino
          </span>
          <span>
            <IconBarbell aria-hidden="true" /> penalidade de carga
          </span>
        </span>
      ) : (
        <>
          <Choice
            label="Mostrar perícias"
            value={scope}
            options={SKILL_SCOPES}
            onChange={setScope}
          />
          {momentBonus}
        </>
      )}
      {editing ? (
        <div className={SKILL_COLUMNS} data-skills>
          <div>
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
    <ul className={SKILL_LIST} aria-label="Perícias">
      {shown.map((skill) => {
        const isTrained = (data.skills[skill.key]?.trained ?? 0) > 0;
        const attribute = skillAttribute(data, skill);
        return (
          <li key={skill.key} className={SKILL_ITEM}>
            <button
              type="button"
              className={SKILL_ROLL}
              title={`Rolar ${skill.label}`}
              data-trained={isTrained || undefined}
              onClick={() => onRoll(skillTest(data, skill))}
            >
              <IconDice5 aria-hidden="true" />
              <span className={SKILL_ROLL_NAME}>
                {skill.label}
                {skill.trainedOnly && !isTrained && <small>só com treino</small>}
              </span>{" "}
              <span className={SKILL_ROLL_FACT}>
                {attributes.find((entry) => entry.key === attribute)?.short}
              </span>{" "}
              <span className={SKILL_ROLL_FACT}>{diceText(data, attribute)}</span>{" "}
              <b className={SKILL_ROLL_TOTAL} data-boosted={bonus !== 0 || undefined}>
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
    <table className={TABLE}>
      <colgroup>
        <col />
        <col className={TRAINING_HEADING} />
        <col className={BONUS_HEADING} />
        <col className={TOTAL_HEADING} />
      </colgroup>
      <thead className={continued ? SECOND_HEAD : undefined}>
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
        <span className={SKILL_CELL}>
          <button
            type="button"
            className={SKILL_NAME}
            title={`Rolar ${skill.label}`}
            onClick={() => onRoll(skillTest(data, skill))}
          >
            <IconDice5 aria-hidden="true" />
            {skill.label}
          </button>
          <span className={SKILL_FACTS}>
            <select
              className={SKILL_ATTRIBUTE}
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
          className={TRAINING}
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
          className={BONUS}
          live
          aria-label={`Outros bônus em ${skill.label}`}
          value={entry.other}
          onCommit={(bonus) => onChange(setSkillBonus(data, skill.key, bonus))}
        />
      </td>
      <td className={SKILL_TOTAL}>
        <span>{total < 0 ? "−" : "+"}</span>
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
      <div className={IDENTITY}>
        {fields.map(([key, label]) => (
          <div key={key} className={LABELLED} data-wide={key === "notes" || undefined}>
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
