import { IconAlertTriangle, IconDice5, IconPlus } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Card, InlineEditor } from "@/components/Card";
import { CreateForm, readCount } from "@/components/CreateForm";
import { EntryMenu } from "@/components/EntryMenu";
import { Write, type FormValues } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { PanelError } from "@/components/PanelText";
import { PointsMeter } from "@/components/PointsMeter";
import { RichField } from "@/components/RichField";
import { EntryText, SheetEntries, SheetEntry } from "@/components/SheetEntry";
import { SmallButton } from "@/components/SmallButton";
import { toastUndo } from "@/components/Toaster";
import { Empty } from "@/components/SheetCards";
import { useSheetSource } from "@/hooks/catalog/useSheetBook";
import { SystemConditions } from "@/hooks/characters/conditionEffects";
import { useConditionEffect } from "@/hooks/characters/useConditionEffect";
import type { CharacterRecord } from "@/types/character";
import type { BlockSheet, SheetBar, SheetNumber, SheetRoll } from "@/types/blockSheet";
import type { RollRequest } from "@/types/dice";
import type { VitalsDiff } from "@/utils/characters/vitalsDiff";
import { formatExpression, parseTypedDice } from "@/utils/dice/dice";
import { createId } from "@/utils/id";
import {
  BAR_LIMIT,
  barValues,
  DICE_LIMIT,
  ENTRY_NAME_LIMIT,
  ENTRY_TEXT_LIMIT,
  MAX_BARS,
  MAX_NUMBERS,
  MAX_ROLLS,
  MAX_SHEET_CONDITIONS,
  NAME_LIMIT,
  NUMBER_LIMIT,
  rollRequest,
} from "@/utils/systems/blockSheet";

export type BlockUpdate = (change: <T extends BlockSheet>(current: T) => T) => void;

interface BlockCardProps {
  data: BlockSheet;
  onChange: BlockUpdate;
}

type Editing = "new" | string | null;

export const nameOf = (text = "") => text.trim().slice(0, NAME_LIMIT);
export const named = (text = "") => text.trim().slice(0, ENTRY_NAME_LIMIT);
export const written = (text = "") => text.slice(0, ENTRY_TEXT_LIMIT);

export function saveEntry<T extends { id: string }>(entries: T[], entry: T): T[] {
  return entries.some(({ id }) => id === entry.id)
    ? entries.map((current) => (current.id === entry.id ? entry : current))
    : [...entries, entry];
}

function removeEntry(
  key: "bars" | "numbers" | "rolls",
  entry: { id: string; name: string },
  onChange: BlockUpdate,
) {
  let removed: { entry: SheetBar | SheetNumber | SheetRoll; index: number } | undefined;
  onChange((current) => {
    const index = current[key].findIndex(({ id }) => id === entry.id);
    const found = current[key][index];
    removed = found && { entry: found, index };
    return { ...current, [key]: current[key].filter(({ id }) => id !== entry.id) };
  });
  toastUndo(`${entry.name} saiu da ficha.`, () =>
    onChange((current) => {
      if (!removed) return current;
      const { index } = removed;
      return {
        ...current,
        [key]: [...current[key].slice(0, index), removed.entry, ...current[key].slice(index)],
      };
    }),
  );
}

export function CreateButton({
  label,
  full,
  limit,
  wide = false,
  book,
  onClick,
}: {
  label: string;
  full: boolean;
  limit: string;
  wide?: boolean;
  book?: ReactNode;
  onClick: () => void;
}) {
  if (full) {
    return (
      <p className="col-span-full m-0 [font:400_var(--text-sm)/1.4_var(--font-sans)] text-muted">
        Esta ficha já tem {limit}, o máximo.
      </p>
    );
  }
  const create = (
    <Button tone="primary" className={wide ? undefined : "justify-self-start"} onClick={onClick}>
      <IconPlus aria-hidden="true" />
      {label}
    </Button>
  );
  if (!book) return create;
  return (
    <div className="flex flex-wrap gap-2">
      {create}
      {book}
    </div>
  );
}

export function BarsCard({
  data,
  onChange,
  onBars,
  fixed = false,
}: BlockCardProps & { onBars: (diff: VitalsDiff) => void; fixed?: boolean }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [temps, setTemps] = useState(false);
  const values = barValues(data);
  const edited = data.bars.find(({ id }) => id === editing);
  const setBar = (bar: SheetBar) =>
    onChange((current) => ({ ...current, bars: saveEntry(current.bars, bar) }));
  const putFirst = (bar: SheetBar) =>
    onChange((current) => ({
      ...current,
      bars: [bar, ...current.bars.filter(({ id }) => id !== bar.id)],
    }));

  const editor = temps ? (
    <CreateForm
      title="Pontos temporários"
      variants={[
        {
          value: "temporarios",
          label: "Temporários",
          fields: values.map(({ id, name, temp }) => ({
            name: id,
            label: `${name} temporários`,
            initial: String(temp),
            count: { min: 0, max: 999 },
          })),
        },
      ]}
      onClose={() => setTemps(false)}
      onSave={(typed) => {
        const changed = values
          .map(({ id, temp }) => [id, Math.max(0, readCount(typed[id], temp)), temp] as const)
          .filter(([, next, temp]) => next !== temp);
        if (changed.length > 0) {
          onBars({ tempBars: Object.fromEntries(changed.map(([id, next]) => [id, next])) });
        }
      }}
    />
  ) : editing !== null ? (
    <CreateForm
      title={edited ? `Editar ${edited.name}` : "Criar barra"}
      variants={[
        {
          value: "barra",
          label: "Barra",
          fields: [
            { name: "name", label: "Nome", required: true, placeholder: "Vida, Mana, Fôlego…" },
            { name: "max", label: "Máximo", initial: "10", count: { min: 1, max: BAR_LIMIT } },
          ],
        },
      ]}
      values={edited && { name: edited.name, max: String(edited.max) }}
      onClose={() => setEditing(null)}
      onSave={(typed) =>
        setBar({
          id: edited?.id ?? createId("bar"),
          name: nameOf(typed.name),
          max: readCount(typed.max, 10),
        })
      }
    />
  ) : null;

  return (
    <Card label="Barras" editor={editor}>
      {values.length === 0 && <Empty>Nenhuma barra ainda.</Empty>}
      {values.length > 0 && (
        <div className="grid gap-4">
          {values.map(({ id, name, max, current, temp }, index) => {
            const bar = { id, name, max };
            return (
              <PointsMeter
                key={id}
                id={id}
                label={name}
                name={name}
                current={current}
                temp={temp}
                limit={max}
                onDelta={(delta) => onBars({ bars: { [id]: delta } })}
                onRestore={(previous) =>
                  onBars({
                    bars: { [id]: previous.current - current },
                    ...(previous.temp !== temp ? { tempBars: { [id]: previous.temp } } : {}),
                  })
                }
                onLimit={
                  fixed
                    ? undefined
                    : (next) => setBar({ ...bar, max: Math.min(BAR_LIMIT, Math.max(1, next)) })
                }
                onEditTemps={() => setTemps(true)}
                menu={
                  !fixed && (
                    <EntryMenu
                      name={name}
                      options={[
                        { label: "Editar", onSelect: () => setEditing(id) },
                        ...(index > 0
                          ? [{ label: "Pôr em primeiro", onSelect: () => putFirst(bar) }]
                          : []),
                        {
                          label: "Remover",
                          danger: true,
                          onSelect: () => removeEntry("bars", bar, onChange),
                        },
                      ]}
                    />
                  )
                }
              />
            );
          })}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {!fixed && (
          <CreateButton
            label="Criar barra"
            wide
            full={data.bars.length >= MAX_BARS}
            limit={`${MAX_BARS} barras`}
            onClick={() => setEditing("new")}
          />
        )}
        {values.length > 0 && (
          <Button tone="secondary" onClick={() => setTemps(true)}>
            <IconPlus aria-hidden="true" />
            Temporários
          </Button>
        )}
      </div>
    </Card>
  );
}

export function BlockRows({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="m-0 p-0 list-none grid" aria-label={label}>
      {children}
    </ul>
  );
}

export function BlockRow({ children, menu }: { children: ReactNode; menu: ReactNode }) {
  return (
    <li className="flex items-center gap-2 min-h-[46px] py-1 border-line not-first:border-t">
      {children}
      {menu}
    </li>
  );
}

interface ValueEntry {
  id: string;
  name: string;
  value: number;
}

interface ValuesCardProps {
  label: string;
  one: string;
  empty: string;
  create: string;
  valueLabel: string;
  placeholder: string;
  initial: string;
  entries: readonly ValueEntry[];
  range: { min: number; max: number };
  most: { count: number; text: string };
  onSave: (entry: ValueEntry) => void;
  onRemove: (entry: ValueEntry) => void;
}

function ValuesCard({
  label,
  one,
  empty,
  create,
  valueLabel,
  placeholder,
  initial,
  entries,
  range,
  most,
  onSave,
  onRemove,
}: ValuesCardProps) {
  const [editing, setEditing] = useState<Editing>(null);
  const edited = entries.find(({ id }) => id === editing);
  return (
    <Card
      label={label}
      editor={
        editing !== null && (
          <CreateForm
            title={edited ? `Editar ${edited.name}` : create}
            variants={[
              {
                value: "valor",
                label: one,
                fields: [
                  { name: "name", label: "Nome", required: true, placeholder },
                  { name: "value", label: valueLabel, initial, count: range },
                ],
              },
            ]}
            values={edited && { name: edited.name, value: String(edited.value) }}
            onClose={() => setEditing(null)}
            onSave={(typed) =>
              onSave({
                id: edited?.id ?? "",
                name: nameOf(typed.name),
                value: readCount(typed.value, Number(initial)),
              })
            }
          />
        )
      }
    >
      {entries.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <BlockRows label={label}>
          {entries.map((entry) => (
            <BlockRow
              key={entry.id}
              menu={
                <EntryMenu
                  name={entry.name}
                  options={[
                    { label: "Editar", onSelect: () => setEditing(entry.id) },
                    { label: "Remover", danger: true, onSelect: () => onRemove(entry) },
                  ]}
                />
              }
            >
              <span className="flex-1 min-w-0 px-1.5 wrap-anywhere text-[length:var(--text-lg)] leading-[1.35] font-medium">
                {entry.name}
              </span>
              <NumberField
                aria-label={entry.name}
                className="flex-none w-[76px] h-[var(--control-height,32px)] px-1 text-center [font-family:var(--font-stencil)] text-[length:var(--text-touch)] leading-none"
                live
                value={entry.value}
                min={range.min}
                max={range.max}
                onFocus={(event) => event.currentTarget.select()}
                onCommit={(value) => onSave({ ...entry, value })}
              />
            </BlockRow>
          ))}
        </BlockRows>
      )}
      <CreateButton
        label={create}
        full={entries.length >= most.count}
        limit={most.text}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}

export function NumbersCard({ data, onChange }: BlockCardProps) {
  return (
    <ValuesCard
      label="Números"
      one="Número"
      empty="Nenhum número ainda."
      create="Criar número"
      valueLabel="Valor"
      placeholder="Força, Defesa, Nível…"
      initial="0"
      entries={data.numbers}
      range={{ min: -NUMBER_LIMIT, max: NUMBER_LIMIT }}
      most={{ count: MAX_NUMBERS, text: `${MAX_NUMBERS} números` }}
      onSave={(entry) =>
        onChange((current) => ({
          ...current,
          numbers: saveEntry(current.numbers, { ...entry, id: entry.id || createId("num") }),
        }))
      }
      onRemove={(entry) => removeEntry("numbers", entry, onChange)}
    />
  );
}

export function BarLimitsCard({ data, onChange }: BlockCardProps) {
  return (
    <ValuesCard
      label="Barras"
      one="Barra"
      empty="Nenhuma barra ainda."
      create="Criar barra"
      valueLabel="Máximo"
      placeholder="Vida, Mana, Fôlego…"
      initial="10"
      entries={data.bars.map(({ id, name, max }) => ({ id, name, value: max }))}
      range={{ min: 1, max: BAR_LIMIT }}
      most={{ count: MAX_BARS, text: `${MAX_BARS} barras` }}
      onSave={({ id, name, value }) =>
        onChange((current) => ({
          ...current,
          bars: saveEntry(current.bars, { id: id || createId("bar"), name, max: value }),
        }))
      }
      onRemove={(entry) => removeEntry("bars", entry, onChange)}
    />
  );
}

function RollEditor({
  entry,
  onSave,
  onClose,
}: {
  entry?: SheetRoll;
  onSave: (entry: SheetRoll) => void;
  onClose: () => void;
}) {
  const [values, setValues] = useState<FormValues>({
    name: entry?.name ?? "",
    dice: entry?.dice ?? "",
  });
  const [tried, setTried] = useState(false);
  const dice = (values.dice ?? "").trim().slice(0, DICE_LIMIT);
  const readable = parseTypedDice(dice).expression !== null;
  const onSet = (key: string, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));
  return (
    <InlineEditor
      title={entry ? `Editar ${entry.name}` : "Criar rolagem"}
      onCancel={onClose}
      onSave={() => {
        const name = nameOf(values.name);
        setTried(true);
        if (!name || !readable) return;
        onSave({ ...entry, id: entry?.id ?? createId("roll"), name, dice });
        onClose();
      }}
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-[18px]">
        <Write
          label="Nome"
          field="name"
          values={values}
          onSet={onSet}
          required
          placeholder="Ataque com espada"
        />
        <Write
          label="Dados"
          field="dice"
          values={values}
          onSet={onSet}
          required
          placeholder="2d6+1"
        />
      </div>
      {tried && dice && !readable && (
        <PanelError role="alert">Não entendi esses dados. Escreva como 2d6+1.</PanelError>
      )}
    </InlineEditor>
  );
}

export function RollsCard({
  data,
  onChange,
  onRoll,
}: BlockCardProps & { onRoll?: (request: RollRequest) => void }) {
  const [editing, setEditing] = useState<Editing>(null);
  const edited = data.rolls.find(({ id }) => id === editing);
  return (
    <Card
      label="Rolagens"
      editor={
        editing !== null && (
          <RollEditor
            entry={edited}
            onSave={(entry) =>
              onChange((current) => ({ ...current, rolls: saveEntry(current.rolls, entry) }))
            }
            onClose={() => setEditing(null)}
          />
        )
      }
    >
      {data.rolls.length === 0 ? (
        <Empty>Nenhuma rolagem ainda.</Empty>
      ) : (
        <BlockRows label="Rolagens">
          {data.rolls.map((entry) => {
            const request = rollRequest(entry);
            return (
              <BlockRow
                key={entry.id}
                menu={
                  <EntryMenu
                    name={entry.name}
                    options={[
                      { label: "Editar", onSelect: () => setEditing(entry.id) },
                      {
                        label: "Remover",
                        danger: true,
                        onSelect: () => removeEntry("rolls", entry, onChange),
                      },
                    ]}
                  />
                }
              >
                <button
                  type="button"
                  className="flex flex-1 items-center gap-2.5 min-w-0 min-h-[38px] pointer-coarse:min-h-11 py-1 px-1.5 text-left text-text bg-transparent border-0 [font-family:var(--font-sans)] text-[length:var(--text-lg)] leading-[1.35] font-medium rounded-sm enabled:hover:bg-hover focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2 disabled:text-muted"
                  title={`${onRoll ? "Rolar" : "Editar"} ${entry.name}`}
                  disabled={Boolean(onRoll) && !request}
                  onClick={() => (onRoll ? request && onRoll(request) : setEditing(entry.id))}
                >
                  <IconDice5 className="flex-none size-[18px] text-muted" aria-hidden="true" />
                  <span className="flex-1 min-w-0 wrap-anywhere">{entry.name}</span>{" "}
                  <b className="flex-none max-w-[45%] wrap-anywhere text-right [font-family:var(--font-stencil)] text-[length:var(--text-touch)] font-normal leading-tight">
                    {request ? formatExpression({ count: 1, modifier: 0, ...request }) : entry.dice}
                  </b>
                </button>
              </BlockRow>
            );
          })}
        </BlockRows>
      )}
      <CreateButton
        label="Criar rolagem"
        full={data.rolls.length >= MAX_ROLLS}
        limit={`${MAX_ROLLS} rolagens`}
        onClick={() => setEditing("new")}
      />
    </Card>
  );
}

function SheetCondition({ name, onRemove }: { name: string; onRemove: () => void }) {
  const text = useConditionEffect()(name);
  return (
    <SheetEntry
      icon={IconAlertTriangle}
      name={name}
      menu={[{ label: "Remover", danger: true, onSelect: onRemove }]}
    >
      {text && <EntryText name={name} text={text} />}
    </SheetEntry>
  );
}

function SheetConditionTexts({
  record,
  children,
}: {
  record: Pick<CharacterRecord, "system" | "campaignId">;
  children: ReactNode;
}) {
  const { from } = useSheetSource(record);
  return from ? (
    <SystemConditions system={from} campaignId={record.campaignId}>
      {children}
    </SystemConditions>
  ) : (
    children
  );
}

export function TypedConditionsCard({
  record,
  conditions,
  known,
  book,
  onBars,
}: {
  record: Pick<CharacterRecord, "system" | "campaignId">;
  conditions: readonly string[];
  book?: ReactNode;
  known?: readonly string[];
  onBars: (diff: VitalsDiff) => void;
}) {
  const [adding, setAdding] = useState(false);
  const full = conditions.length >= MAX_SHEET_CONDITIONS;
  const free = (known ?? []).filter((name) => !conditions.includes(name));
  return (
    <Card
      label="Condições"
      meta={
        !adding &&
        !full && (
          <SmallButton onClick={() => setAdding(true)}>
            <IconPlus aria-hidden="true" />
            Pôr condição
          </SmallButton>
        )
      }
      editor={
        adding && (
          <CreateForm
            title="Pôr condição"
            variants={[
              {
                value: "condicao",
                label: "Condição",
                fields: [
                  known
                    ? {
                        name: "name",
                        label: "Condição",
                        initial: free[0] ?? "",
                        options: free.map((name) => ({ value: name, label: name })),
                      }
                    : {
                        name: "name",
                        label: "Condição",
                        required: true,
                        placeholder: "Envenenado, no chão…",
                      },
                ],
              },
            ]}
            onClose={() => setAdding(false)}
            onSave={(typed) => {
              const name = nameOf(typed.name);
              if (name && !conditions.includes(name)) onBars({ addConditions: [name] });
            }}
          />
        )
      }
    >
      {conditions.length === 0 ? (
        <Empty>Nenhuma condição.</Empty>
      ) : (
        <SheetConditionTexts record={record}>
          <SheetEntries label="Condições em efeito">
            {conditions.map((name) => (
              <li key={name}>
                <SheetCondition name={name} onRemove={() => onBars({ removeConditions: [name] })} />
              </li>
            ))}
          </SheetEntries>
        </SheetConditionTexts>
      )}
      {!full && book}
      {full && <Empty>Esta ficha já tem {MAX_SHEET_CONDITIONS} condições, o máximo.</Empty>}
    </Card>
  );
}

export function NotesCard({ data, onChange }: BlockCardProps) {
  return (
    <Card label="Anotações">
      <RichField
        label="Anotações"
        value={data.notes}
        onChange={(notes) => onChange((current) => ({ ...current, notes }))}
      />
    </Card>
  );
}
