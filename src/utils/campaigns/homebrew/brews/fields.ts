import type { CreatedValues } from "@/types/character";
import type { CatalogEntry } from "@/types/ordem";
import type { CatalogFact } from "@/utils/catalog/facts";
import type { ResultLine } from "@/utils/catalog/kinds";
import { parseTypedDice } from "@/utils/dice/dice";
import { listOf, numberOf, optionValue, recordOf, textOf } from "@/utils/transfer/fields";
import { ENTRY_TEXT_LIMIT } from "@/utils/systems/blockSheet";
import { packedDraft, packedValues } from "../homebrew";
import { readObject, readWords, writeList } from "../homebrewLists";
import { answerOf, field, free, type Part, type PartOption } from "../questions";
import { newName, type Brew, type BrewField, type RowsField } from "./brew";

type Data = Record<string, unknown>;

type Row = CreatedValues;

const NO_NAME = "Sem nome";
const TEXT_TYPES = ["text", "long", "dice"];

export const YES_NO: readonly PartOption[] = [
  { value: "sim", label: "Sim" },
  { value: "nao", label: "Não" },
];

interface BrewSpec extends Omit<
  Brew,
  "begin" | "brief" | "start" | "read" | "write" | "copy" | "withImage"
> {
  withImage?: boolean;
  defaults?: CreatedValues;
  brief?: Brew["brief"];
  shape?: { open: (data: Data) => Data; close: (flat: Data, base: Data) => Data };
}

export const readRows = (raw: string | undefined): Row[] =>
  listOf(JSON.parse(raw || "[]")).map((row) =>
    Object.fromEntries(Object.entries(recordOf(row)).map(([key, value]) => [key, textOf(value)])),
  );

export const blankRow = ({ of }: RowsField): Row =>
  Object.fromEntries(of.map((item) => [item.key, item.type === "number" ? String(item.min) : ""]));

const isBlank = ({ of }: RowsField, row: Row) =>
  of.every(({ key, type }) => !TEXT_TYPES.includes(type) || !row[key]?.trim());

export const hasUnreadDice = (rows: RowsField, row: Row) =>
  !isBlank(rows, row) &&
  rows.of.some(({ key, type }) => type === "dice" && !parseTypedDice(row[key] ?? "").expression);

function writtenRow({ of }: RowsField, row: Row): Data {
  const data = writeFields(of, row);
  const title = of.find(({ type }) => type === "text")?.key;
  return {
    ...readObject(row.base),
    ...data,
    ...(title && !data[title] ? { [title]: NO_NAME } : {}),
  };
}

function writtenValue(item: BrewField, raw: string): unknown {
  switch (item.type) {
    case "number":
      return Math.min(item.max, Math.max(item.min, Number.parseInt(raw, 10) || 0));
    case "text":
      return raw.trim().slice(0, item.limit);
    case "flag":
      return raw === "sim";
    case "many":
      return readWords(raw);
    case "rows":
      return readRows(raw)
        .filter((row) => !isBlank(item, row) && !hasUnreadDice(item, row))
        .map((row) => writtenRow(item, row));
    default:
      return raw.trim();
  }
}

export const writeFields = (fields: readonly BrewField[], values: CreatedValues): Data =>
  Object.fromEntries(fields.map((item) => [item.key, writtenValue(item, values[item.key] ?? "")]));

function readValue(item: BrewField, value: unknown): string | null {
  switch (item.type) {
    case "number": {
      const digits = numberOf(value)?.toString() ?? null;
      return item.options && digits ? optionValue(item.options, digits) : digits;
    }
    case "flag":
      return typeof value === "boolean" ? (value ? "sim" : "nao") : null;
    case "choice":
      return optionValue(item.options, textOf(value));
    case "many":
      return Array.isArray(value)
        ? writeList(
            value.map(textOf).filter((word) => item.withClasses || optionValue(item.options, word)),
          )
        : null;
    case "rows":
      return Array.isArray(value)
        ? writeList(
            value.map(recordOf).map((row) => ({
              ...blankRow(item),
              ...readFields(item.of, row),
              base: JSON.stringify(row),
            })),
          )
        : null;
    default:
      return value === undefined ? null : textOf(value);
  }
}

export const readFields = (fields: readonly BrewField[], data: Data): CreatedValues =>
  Object.fromEntries(
    fields.flatMap((item) => {
      const value = readValue(item, data[item.key]);
      return value === null ? [] : [[item.key, value]];
    }),
  );

export function shownValue(item: BrewField, values: CreatedValues): string {
  const value = values[item.key] ?? "";
  const labelOf = (options: readonly PartOption[], word: string) =>
    options.find((option) => option.value === word)?.label ?? word;
  if (item.type === "flag") return labelOf(YES_NO, value);
  if (item.type === "many") {
    return readWords(value)
      .map((word) => labelOf(item.options, word))
      .join(", ");
  }
  return "options" in item && item.options && value ? labelOf(item.options, value) : value;
}

const isLong = ({ type }: BrewField) => type === "long" || type === "rows";

export const factsOf = ({ fields, read }: Brew, entry: CatalogEntry): CatalogFact[] => {
  const values = read(entry);
  return fields
    .filter((item) => !isLong(item))
    .map((item): CatalogFact => [item.label, shownValue(item, values)])
    .filter(([, value]) => value);
};

const SHORT_LINE = 2;
const WEAPON_LINE = 3;

export const shortLine = (brew: Brew, entry: CatalogEntry): ResultLine => ({
  element: null,
  parts: factsOf(brew, entry)
    .slice(0, brew.kind === "weapon" ? WEAPON_LINE : SHORT_LINE)
    .map(([label, value]) => (Number.isNaN(Number(value)) ? String(value) : `${label} ${value}`)),
});

export const longTexts = ({ fields, read }: Brew, entry: CatalogEntry): string[] => {
  const values = read(entry);
  return fields.filter(isLong).flatMap((item) =>
    item.type === "rows"
      ? readRows(values[item.key]).map((row) =>
          item.of
            .map((part) => shownValue(part, row))
            .filter(Boolean)
            .join(". "),
        )
      : (values[item.key] ?? ""),
  );
};

const isRolls = (item: BrewField): item is RowsField =>
  item.type === "rows" && item.of.some(({ type }) => type === "dice");

function rowLine({ of }: RowsField, row: Row): string {
  const title = of.find(({ type }) => type === "text");
  const long = of.find(({ type }) => type === "long");
  const facts = of
    .filter((part) => part !== title && part !== long && shownValue(part, row))
    .map((part) => (long ? `${part.label} ${shownValue(part, row)}` : shownValue(part, row)))
    .join(", ");
  const name = row[title?.key ?? ""] ?? "";
  if (!long) return `${name}: ${facts}`;
  return `${facts ? `${name} (${facts})` : name}. ${row[long.key] ?? ""}`.trim();
}

const CUT_NOTE = "\n… O texto completo está no Catálogo.";

export const fittedText = (text: string): string =>
  text.length > ENTRY_TEXT_LIMIT
    ? `${text.slice(0, ENTRY_TEXT_LIMIT - CUT_NOTE.length)}${CUT_NOTE}`
    : text;

export function writtenText(brew: Brew, entry: CatalogEntry): string {
  const values = brew.read(entry);
  const lines = [
    ...factsOf(brew, entry).map(([label, value]) => `${label}: ${value}`),
    values[brew.textKey],
    ...brew.fields
      .filter((item) => isLong(item) && item.key !== brew.textKey && !isRolls(item))
      .flatMap((item) =>
        item.type === "rows"
          ? readRows(values[item.key]).map((row) => rowLine(item, row))
          : values[item.key] && `${item.label}. ${values[item.key]}`,
      ),
  ];
  return fittedText(lines.filter(Boolean).join("\n"));
}

export function writtenRolls({ fields, read }: Brew, entry: CatalogEntry) {
  const values = read(entry);
  return fields.filter(isRolls).flatMap((rolls) => {
    const title = rolls.of.find(({ type }) => type === "text")?.key ?? "";
    const dice = rolls.of.find(({ type }) => type === "dice")?.key ?? "";
    return readRows(values[rolls.key])
      .filter((row) => row[dice])
      .map((row) => ({ name: row[title] || entry.name, dice: row[dice] ?? "" }));
  });
}

const withoutEnglish = (data: Data): Data =>
  JSON.parse(JSON.stringify(data, (key, value) => (key === "originalName" ? undefined : value)));

const firstAnswer: Brew["brief"] = (values, [first]) =>
  first?.read(values) ? answerOf(first, values).label : "";

export function fieldsBrew({
  defaults = {},
  shape,
  withImage = false,
  brief = firstAnswer,
  ...spec
}: BrewSpec): Brew {
  const { kind, fields } = spec;
  const blank = Object.fromEntries(
    fields.map((item) => [item.key, item.type === "number" ? String(item.min) : ""]),
  );
  const start = (given: CreatedValues) => ({ ...blank, ...defaults, ...given });
  const read: Brew["read"] = (entry) => ({
    ...packedValues(entry, newName(spec)),
    ...readFields(fields, shape?.open(entry.data) ?? entry.data),
  });
  return {
    ...spec,
    withImage,
    brief,
    begin: () => ({}),
    start,
    read,
    write: (values) => {
      const flat = writeFields(fields, values);
      const data = shape?.close(flat, readObject(values.base)) ?? flat;
      return packedDraft(kind, newName(spec), values, data);
    },
    copy: (entry) => start(read({ ...entry, data: withoutEnglish(entry.data) })),
  };
}

type Question = Pick<Part, "label" | "question" | "hint" | "options"> &
  Partial<Pick<Part, "typed" | "more" | "show">>;

export const ask = (key: string, question: Question): Part => ({ ...field(key), ...question });

export const text = (key: string, from: string, label: string): BrewField => ({
  type: "text",
  key,
  from,
  label,
});

export const long = (key: string, from: string, label: string): BrewField => ({
  type: "long",
  key,
  from,
  label,
});

export const choice = (
  key: string,
  from: string,
  label: string,
  options: readonly PartOption[],
): BrewField => ({ type: "choice", key, from, label, options });

export const many = (
  key: string,
  from: string,
  label: string,
  options: readonly PartOption[],
): BrewField => ({ type: "many", key, from, label, options });

export const features = (...before: BrewField[]): RowsField => ({
  type: "rows",
  key: "features",
  from: "habilidades",
  label: "Habilidades",
  add: "Acrescentar habilidade",
  of: [...before, text("name", "nome", "Nome"), long("text", "descricao", "O que faz")],
});

const LONG_ANSWER = 60;

export const typed = (example: string) => ({ example, read: free, limit: LONG_ANSWER });

export const DESCRIPTION: BrewField = {
  type: "long",
  key: "description",
  from: "descricao",
  label: "Descrição",
};
