import type { CreatedValues } from "@/types/character";
import type { CatalogEntry, HomebrewDraft, OrdemCatalog } from "@/types/ordem";
import type { RawItem, Reading } from "@/types/transfer";
import { brewOf, brewsOf } from "@/utils/campaigns/homebrew/brews";
import { titleOf, type Brew, type BrewField } from "@/utils/campaigns/homebrew/brews/brew";
import { YES_NO } from "@/utils/campaigns/homebrew/brews/fields";
import { isDraft } from "@/utils/campaigns/homebrew/homebrew";
import { writeList } from "@/utils/campaigns/homebrew/homebrewLists";
import { parseTypedDice } from "@/utils/dice/dice";
import { sameText } from "@/utils/search";
import { DEFAULT_SYSTEM, fitsCampaign, isOrdem, systemOf } from "@/utils/systems/systems";
import {
  imageIdOf,
  isComplete,
  listOf,
  numberOf,
  optionValue,
  reading,
  recordOf,
  textOf,
} from "./fields";
import {
  homebrewKindOfItem,
  homebrewOrder,
  readHomebrew,
  writeHomebrew,
  type HomebrewRefs,
} from "./homebrew";
import { systemField, systemOfItem, wrongSystem } from "./systems";

const PARENT_KIND = "class";

const brewNamed = (system: string, raw: RawItem): Brew | undefined =>
  brewsOf(system)?.brews.find(({ type }) => sameText(type, textOf(raw.tipo)));

export const brewKindOfItem = (system: string, raw: RawItem): string | null =>
  isOrdem(system) ? homebrewKindOfItem(raw) : (brewNamed(system, raw)?.kind ?? null);

function looseValue(item: BrewField, given: unknown, warnings: string[]): string | null {
  const missing = (name: string) => {
    warnings.push(`${item.label} “${name}” não existe`);
    return null;
  };
  switch (item.type) {
    case "number": {
      const digits = numberOf(given)?.toString();
      if (!item.options) return digits ?? missing(textOf(given));
      return (
        optionValue(item.options, textOf(given)) ??
        optionValue(item.options, digits ?? "") ??
        missing(textOf(given))
      );
    }
    case "flag": {
      if (typeof given === "boolean") return given ? "sim" : "nao";
      return optionValue(YES_NO, textOf(given)) ?? missing(textOf(given));
    }
    case "choice":
      return optionValue(item.options, textOf(given)) ?? missing(textOf(given));
    case "many":
      return writeList(
        listOf(given)
          .map(textOf)
          .flatMap(
            (name) =>
              optionValue(item.options, name) ?? (item.withClasses ? name : (missing(name) ?? [])),
          ),
      );
    case "rows":
      return writeList(
        listOf(given)
          .map((row) => looseRow(item.of, recordOf(row), warnings))
          .filter((row) => row !== null),
      );
    default:
      return textOf(given);
  }
}

function looseRow(fields: readonly BrewField[], raw: RawItem, warnings: string[]) {
  for (const { from } of fields.filter(({ type }) => type === "dice")) {
    if (!parseTypedDice(textOf(raw[from])).expression) {
      warnings.push(`Rolagem com dados “${textOf(raw[from])}” ficou de fora`);
      return null;
    }
  }
  return looseValues(fields, raw, warnings);
}

function looseValues(
  fields: readonly BrewField[],
  raw: RawItem,
  warnings: string[],
): CreatedValues {
  const values: CreatedValues = {};
  for (const item of fields) {
    const given = raw[item.from];
    if (given === undefined || given === null || given === "") continue;
    const value = looseValue(item, given, warnings);
    if (value !== null) values[item.key] = value;
  }
  return values;
}

function savedValues(brew: Brew, raw: RawItem): CreatedValues {
  return brew.read({
    id: "",
    slug: "",
    source: "",
    ownerId: null,
    campaignId: null,
    kind: brew.kind,
    name: textOf(raw.nome),
    draft: raw.rascunho === true,
    data: recordOf(raw.dados),
  });
}

function problemOf(system: string, raw: RawItem): string | null {
  const given = systemOfItem(raw);
  if ("problem" in given) return given.problem;
  const fromOrdem = !textOf(raw.sistema) && isComplete(raw);
  const own = textOf(raw.sistema) ? given.system : fromOrdem ? DEFAULT_SYSTEM : system;
  if (!fitsCampaign(own, system)) return wrongSystem(own, system);
  if (!textOf(raw.tipo)) return "Sem tipo";
  return brewKindOfItem(system, raw)
    ? null
    : `Tipo “${textOf(raw.tipo)}” não existe em ${systemOf(system)?.name ?? system}`;
}

export function readBrew(system: string, raw: RawItem, refs: HomebrewRefs): Reading<HomebrewDraft> {
  const problem = problemOf(system, raw);
  if (problem) return reading(raw, "", { problem });
  if (isOrdem(system)) return readHomebrew(raw, refs);
  const brew = brewNamed(system, raw)!;
  const warnings: string[] = [];
  const imageAssetId = imageIdOf(raw);
  const values = brew.start({
    ...(isComplete(raw) ? savedValues(brew, raw) : looseValues(brew.fields, raw, warnings)),
    ...(imageAssetId ? { imageAssetId } : {}),
    name: textOf(raw.nome),
  });
  const brief = brew.brief(values, brew.parts({ resource: null, classes: [] }));
  const detail = [titleOf(brew, values), brief].filter(Boolean).join(" · ");
  return reading(raw, detail, { draft: brew.write(values), warnings });
}

export function writeBrew(system: string, entry: CatalogEntry, catalog: OrdemCatalog): RawItem {
  if (isOrdem(system)) return writeHomebrew(entry, catalog);
  return {
    ...systemField(system),
    tipo: brewOf(system, entry.kind)?.type ?? entry.kind,
    nome: entry.name,
    ...(isDraft(entry) ? { rascunho: true } : {}),
    dados: entry.data,
  };
}

export function brewOrder(system: string, items: readonly RawItem[]): RawItem[] {
  if (isOrdem(system)) return homebrewOrder(items);
  const place = (raw: RawItem) => Number(brewKindOfItem(system, raw) !== PARENT_KIND);
  return items.toSorted((left, right) => place(left) - place(right));
}

function exampleValue(item: BrewField, brew: Brew, values: CreatedValues): unknown {
  switch (item.type) {
    case "number": {
      const value = values[item.key] ?? String(item.min);
      return item.options?.find((option) => option.value === value)?.label ?? Number(value);
    }
    case "flag":
      return false;
    case "choice": {
      const options = item.options.filter(({ value }) => value);
      const chosen = options.find(({ value }) => value === values[item.key]);
      return (chosen ?? options[0])?.label;
    }
    case "many":
      return item.options.slice(0, 2).map(({ label }) => label);
    case "rows":
      return [Object.fromEntries(item.of.map((part) => [part.from, exampleValue(part, brew, {})]))];
    case "dice":
      return "2d6";
    default:
      if (item.key === brew.textKey || item.key === "text") return "O que faz.";
      if (item.from === "nome") return "Nome";
      return values[item.key] || exampleAnswer(item, brew);
  }
}

const exampleAnswer = ({ key, label }: BrewField, brew: Brew) =>
  brew
    .parts({ resource: null, classes: [] })
    .find((part) => part.key === key)
    ?.options.at(-1)?.label ?? label;

export const brewExamples = (system: string): RawItem[] =>
  (brewsOf(system)?.brews ?? []).map((brew) => {
    const values = brew.start({});
    return {
      ...systemField(system),
      tipo: brew.type,
      nome: `${brew.singular} de exemplo`,
      ...Object.fromEntries(
        brew.fields.map((item) => [item.from, exampleValue(item, brew, values)]),
      ),
    };
  });

export const brewLines = (system: string): string[] => {
  const brews = brewsOf(system)?.brews ?? [];
  return [
    `- tipo: ${brews.map(({ type }) => type).join(", ")}`,
    ...brews.flatMap(({ type, fields }) =>
      fields.flatMap((item) =>
        "options" in item && item.options
          ? [
              `- ${item.from} (em ${type}): ${item.options
                .filter(({ value }) => value)
                .map(({ label }) => label)
                .join(", ")}`,
            ]
          : [],
      ),
    ),
  ];
};
