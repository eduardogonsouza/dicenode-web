import { z } from "zod";
import type { Ability, FantasySheet, FantasySkill } from "@/types/fantasy";
import type { BookBackground, BookClass, BookEntry, BookSpecies } from "@/types/fantasyBook";
import type { CatalogEntry } from "@/types/ordem";
import { sentence } from "@/utils/catalog/details";
import { plural } from "@/utils/format";
import { createId } from "@/utils/id";
import { freeText } from "@/utils/schema";
import { ENTRY_NAME_LIMIT } from "../blockSheet";
import { bookBackgroundSchema, bookClassSchema, bookSpeciesSchema } from "../fantasy/book";
import { ABILITIES } from "../fantasy/labels";
import { readFantasyEntry, receiveFantasy } from "../fantasy/receive";
import { modifier } from "../fantasy/rules";
import {
  ABILITY_KEYS,
  eachOf,
  lifeBar,
  LIFE,
  newFantasySheet,
  normalizeFantasySheet,
  SKILL_KEYS,
} from "../fantasy/schema";
import { withPlainTexts } from "../receive";
import { pickedEntry, splitList, type Guide, type GuideBook } from "./guide";

type Coins = FantasySheet["coins"];
type Scores = Record<Ability, number | null>;
type Raises = Partial<Record<Ability, 1 | 2>>;

export interface GearOption {
  key: string;
  items: string[];
  coins: Partial<Coins>;
}

export const READY_SCORES: readonly number[] = [15, 14, 13, 12, 10, 8];
export const BUY_RANGE = { min: 8, max: 15 };
export const ROLLED_RANGE = { min: 3, max: 18 };
const BUY_POINTS = 27;
const COSTS: readonly number[] = [0, 1, 2, 3, 4, 5, 7, 9];
const RAISED_LIMIT = 20;
const BASE_ARMOR = 10;
const LIFE_BY_SPECIES: Partial<Record<string, number>> = { anao: 1 };

const METHODS = ["ready", "buy", "typed"] as const;
export type ScoreMethod = (typeof METHODS)[number];

const pickedId = z.string().nullable().catch(null);

const fantasyChoices = z.object({
  classId: pickedId,
  speciesId: pickedId,
  backgroundId: pickedId,
  method: z.enum(METHODS).catch("ready"),
  scores: eachOf<Ability, number | null>(
    ABILITY_KEYS,
    z.number().int().min(ROLLED_RANGE.min).max(ROLLED_RANGE.max).nullable().catch(null),
  ),
  raises: z.partialRecord(z.enum(ABILITY_KEYS), z.union([z.literal(1), z.literal(2)])).catch({}),
  skills: z.array(z.enum(SKILL_KEYS)).catch([]),
  classGear: pickedId,
  backgroundGear: pickedId,
  name: freeText(160),
  player: freeText(120),
});

export type FantasyChoices = z.output<typeof fantasyChoices>;

export const readClass = (entry: CatalogEntry) =>
  readFantasyEntry(bookClassSchema, withPlainTexts(entry));
export const readSpecies = (entry: CatalogEntry) =>
  readFantasyEntry(bookSpeciesSchema, withPlainTexts(entry));
export const readBackground = (entry: CatalogEntry) =>
  readFantasyEntry(bookBackgroundSchema, withPlainTexts(entry));

const READERS: Partial<
  Record<
    string,
    (entry: CatalogEntry) => BookEntry<BookClass | BookSpecies | BookBackground> | null
  >
> = { class: readClass, species: readSpecies, background: readBackground };

export function picksOf(choices: FantasyChoices, book: GuideBook) {
  const klass = pickedEntry(book, "class", choices.classId);
  const background = pickedEntry(book, "background", choices.backgroundId);
  return {
    klass: klass && readClass(klass),
    background: background && readBackground(background),
  };
}

export const chooseClass = (choices: FantasyChoices, classId: string): FantasyChoices => ({
  ...choices,
  classId,
  skills: [],
  classGear: null,
});

export const chooseBackground = (
  choices: FantasyChoices,
  backgroundId: string,
): FantasyChoices => ({ ...choices, backgroundId, raises: {}, backgroundGear: null });

const sameScore = (value: number | null) =>
  Object.fromEntries(ABILITY_KEYS.map((key) => [key, value])) as Scores;

export const chooseMethod = (choices: FantasyChoices, method: ScoreMethod): FantasyChoices => ({
  ...choices,
  method,
  scores: sameScore(method === "buy" ? BUY_RANGE.min : null),
});

export function placeReadyScore(scores: Scores, ability: Ability, value: number | null): Scores {
  const holder = ABILITY_KEYS.find((key) => value !== null && scores[key] === value);
  return {
    ...scores,
    ...(holder && { [holder]: scores[ability] }),
    [ability]: value,
  };
}

const pointCost = (score: number) => COSTS[score - BUY_RANGE.min] ?? Number.POSITIVE_INFINITY;

export const pointsLeft = (scores: Scores): number =>
  BUY_POINTS - ABILITY_KEYS.reduce((sum, key) => sum + pointCost(scores[key] ?? BUY_RANGE.min), 0);

export const canBuy = (scores: Scores, ability: Ability, value: number): boolean =>
  pointsLeft({ ...scores, [ability]: value }) >= 0;

export function raiseOptions(abilities: readonly Ability[]): Raises[] {
  const pairs = abilities.flatMap((two) =>
    abilities.filter((one) => one !== two).map((one): Raises => ({ [two]: 2, [one]: 1 })),
  );
  return abilities.length < 3
    ? pairs
    : [...pairs, Object.fromEntries(abilities.map((key) => [key, 1]))];
}

export const raiseLine = (raises: Raises): string =>
  ABILITY_KEYS.filter((key) => raises[key])
    .toSorted((left, right) => (raises[right] ?? 0) - (raises[left] ?? 0))
    .map((key) => `+${raises[key]} em ${ABILITIES[key]}`)
    .join(", ");

const sameRaises = (left: Raises, right: Raises) =>
  ABILITY_KEYS.every((key) => left[key] === right[key]);

export const finalScores = ({ scores, raises }: FantasyChoices): Record<Ability, number> =>
  Object.fromEntries(
    ABILITY_KEYS.map((key) => [
      key,
      Math.min(RAISED_LIMIT, (scores[key] ?? BASE_ARMOR) + (raises[key] ?? 0)),
    ]),
  ) as Record<Ability, number>;

export function skillChoice(klass: BookClass, background: BookBackground | undefined) {
  const given = background?.skills ?? [];
  const from = klass.skills.from.length > 0 ? klass.skills.from : SKILL_KEYS;
  const open = from.filter((key) => !given.includes(key));
  return { given, open, count: Math.min(klass.skills.choose, open.length) };
}

const COIN = /^(\d[\d.]*)\s*(pc|pp|pe|po|pl)\.?$/i;
const COIN_AFTER_AND = /\s+e\s+(?=\d[\d.]*\s*(?:pc|pp|pe|po|pl)\b)/gi;
const LETTERED = /(?:^|[;,.]?\s*(?:ou\s+)?)\(([A-Z])\)\s*/;

function readGear(key: string, text: string): GearOption {
  const parts = splitList(text.replace(COIN_AFTER_AND, ", "));
  const coins: GearOption["coins"] = {};
  const items = parts.filter((part) => {
    const [, amount, coin] = COIN.exec(part) ?? [];
    if (!amount || !coin) return true;
    coins[coin.toLowerCase() as keyof Coins] = Number(amount.replaceAll(".", ""));
    return false;
  });
  return { key, items, coins };
}

export function gearOptions(text: string): GearOption[] {
  const whole = text.trim();
  if (!whole) return [];
  const [before, ...pieces] = whole.split(LETTERED);
  if (before || pieces.length === 0) return [{ key: "A", items: [whole], coins: {} }];
  return pieces.flatMap((key, index) =>
    index % 2 === 0 ? [readGear(key, pieces[index + 1] ?? "")] : [],
  );
}

export const chosenGear = (options: readonly GearOption[], key: string | null) =>
  options.length === 1 ? options[0] : options.find((option) => option.key === key);

function itemOf(text: string): FantasySheet["items"][number] {
  const [, amount, rest] = /^(\d{1,4})\s+(.+)$/s.exec(text) ?? [];
  const name = sentence(rest ?? text);
  return {
    id: createId("item"),
    name: name.slice(0, ENTRY_NAME_LIMIT),
    quantity: Number(amount ?? 1),
    text: name.length > ENTRY_NAME_LIMIT ? name : "",
  };
}

function fit(choices: FantasyChoices, book: GuideBook): FantasyChoices {
  const { klass, background } = picksOf(choices, book);
  const skills = klass ? skillChoice(klass.data, background?.data) : null;
  const known = (text: string | undefined, key: string | null) =>
    chosenGear(gearOptions(text ?? ""), key) ? key : null;
  return {
    ...choices,
    raises: raiseOptions(background?.data.abilities ?? []).some((option) =>
      sameRaises(option, choices.raises),
    )
      ? choices.raises
      : {},
    skills: skills
      ? choices.skills.filter((key) => skills.open.includes(key)).slice(0, skills.count)
      : [],
    classGear: known(klass?.data.equipment, choices.classGear),
    backgroundGear: known(background?.data.equipment, choices.backgroundGear),
  };
}

function missingScores({ method, scores, raises }: FantasyChoices, options: readonly Raises[]) {
  if (ABILITY_KEYS.some((key) => scores[key] === null)) return "Preencha os seis atributos";
  const left = method === "buy" ? pointsLeft(scores) : 0;
  if (left > 0) return `Distribua ${plural(left, "ponto", "pontos")}`;
  return options.length > 0 && Object.keys(raises).length === 0
    ? "Escolha os aumentos do antecedente"
    : null;
}

function missing(choices: FantasyChoices, book: GuideBook): (string | null)[] {
  const fitted = fit(choices, book);
  const { klass, background } = picksOf(fitted, book);
  const skills = klass ? skillChoice(klass.data, background?.data).count - fitted.skills.length : 0;
  const unpicked = (text: string | undefined, key: string | null) => {
    const options = gearOptions(text ?? "");
    return options.length > 0 && !chosenGear(options, key);
  };
  return [
    klass ? null : "Escolha uma classe",
    pickedEntry(book, "species", fitted.speciesId) ? null : "Escolha uma espécie",
    background ? null : "Escolha um antecedente",
    missingScores(fitted, raiseOptions(background?.data.abilities ?? [])),
    skills > 0 ? `Escolha mais ${plural(skills, "perícia", "perícias")}` : null,
    unpicked(klass?.data.equipment, fitted.classGear) ||
    unpicked(background?.data.equipment, fitted.backgroundGear)
      ? "Escolha o equipamento"
      : null,
    fitted.name.trim() ? null : "Dê um nome ao agente",
  ];
}

function build(choices: FantasyChoices, book: GuideBook): FantasySheet {
  const fitted = fit(choices, book);
  const { klass, background } = picksOf(fitted, book);
  const entries = [
    pickedEntry(book, "background", fitted.backgroundId),
    pickedEntry(book, "class", fitted.classId),
    pickedEntry(book, "species", fitted.speciesId),
  ];
  const sheet = entries.reduce<FantasySheet>(
    (current, entry) => {
      const received = entry && receiveFantasy(current, withPlainTexts(entry));
      return received?.ok ? received.data : current;
    },
    { ...newFantasySheet(), abilities: finalScores(fitted) },
  );
  const gear = [
    chosenGear(gearOptions(klass?.data.equipment ?? ""), fitted.classGear),
    chosenGear(gearOptions(background?.data.equipment ?? ""), fitted.backgroundGear),
  ].filter((option) => option !== undefined);
  const coins = { ...sheet.coins };
  for (const key of gear.flatMap((option) => Object.keys(option.coins)) as (keyof Coins)[]) {
    coins[key] = gear.reduce((sum, option) => sum + (option.coins[key] ?? 0), 0);
  }
  const life = Math.max(
    1,
    sheet.hitDice.size +
      modifier(sheet.abilities.con) +
      (LIFE_BY_SPECIES[entries[2]?.slug ?? ""] ?? 0),
  );
  return normalizeFantasySheet({
    ...sheet,
    bars: [lifeBar(life)],
    vitals: { ...sheet.vitals, [LIFE]: life },
    armorClass: BASE_ARMOR + modifier(sheet.abilities.des),
    skills: {
      ...sheet.skills,
      ...(Object.fromEntries(fitted.skills.map((key) => [key, 1])) as Record<FantasySkill, 1>),
    },
    items: gear.flatMap((option) => option.items.map(itemOf)),
    coins,
  }).data;
}

function scoresLead({ method, scores }: FantasyChoices) {
  if (method === "ready")
    return "Ponha um valor em cada atributo. Se ele já estiver em outro, os dois trocam.";
  if (method === "typed") return "Digite o que saiu nos dados, antes dos aumentos do antecedente.";
  const left = pointsLeft(scores);
  return left > 0
    ? `${plural(left, "ponto", "pontos")} para gastar. Do 14 em diante, cada ponto custa 2.`
    : "Tudo distribuído. Baixe um atributo para subir outro.";
}

function skillsLead(choices: FantasyChoices, book: GuideBook) {
  const { klass, background } = picksOf(choices, book);
  if (!klass) return "";
  return `${choices.skills.length} de ${skillChoice(klass.data, background?.data).count} escolhidas.`;
}

function agentLead(choices: FantasyChoices, book: GuideBook) {
  const { vitals, armorClass, spellAbility } = build(choices, book);
  const spells = spellAbility ? " As magias você escolhe na ficha." : "";
  return `Nível 1, ${vitals[LIFE]} PV e CA ${armorClass} sem armadura.${spells} Só o nome é obrigatório.`;
}

export const fantasyGuide: Guide<FantasyChoices> = {
  steps: [
    {
      label: "Classe",
      title: "O que essa pessoa faz?",
      lead: "A classe dá os pontos de vida, as perícias e as primeiras características.",
    },
    {
      label: "Espécie",
      title: "De que povo ela é?",
      lead: "A espécie dá o deslocamento e alguns traços.",
    },
    {
      label: "Antecedente",
      title: "O que fazia antes?",
      lead: "O antecedente dá duas perícias, um talento e os aumentos de atributo.",
    },
    { label: "Atributos", title: "Distribua os atributos", lead: scoresLead },
    { label: "Perícias", title: "No que tem treino?", lead: skillsLead },
    {
      label: "Equipamento",
      title: "O que leva na mochila?",
      lead: "Itens e moedas vão para a ficha. Lá, “Do catálogo” cria o ataque de cada arma.",
    },
    { label: "Quem é", title: "Quem é essa pessoa?", lead: agentLead },
  ],
  picks: [
    { key: "classId", kind: "class", lost: "a classe" },
    { key: "speciesId", kind: "species", lost: "a espécie" },
    { key: "backgroundId", kind: "background", lost: "o antecedente" },
  ],
  usable: (entry) => Boolean(READERS[entry.kind]?.(entry)),
  fit,
  choices: fantasyChoices,
  blank: () => fantasyChoices.parse({}),
  missing,
  build,
};
