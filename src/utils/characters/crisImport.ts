import { z } from "zod";
import { createId } from "@/utils/id";
import { formatModifier } from "@/utils/dice/dice";
import { crisExtras, crisNotes } from "@/utils/characters/crisExtras";
import { isCrisStandardText } from "@/utils/characters/crisStandardTexts";
import {
  BASE_DEFENSE,
  defense,
  itemResistances,
  RESISTANCE_TYPES,
  resistances,
} from "@/utils/characters/defenses";
import { emptyCharacterData, normalizeCharacter } from "@/utils/characters/normalize";
import {
  attackFromWeapon,
  catalogItem,
  ITEM_UPGRADE_TARGETS,
  skillBonus,
  weaponItem,
} from "@/utils/characters/sheet";
import { classVitals, patenteForPrestige } from "@/utils/ordem/rules";
import { attributes as attributeList, elements, skills as skillList } from "@/utils/ordem/skills";
import { sameText } from "@/utils/search";
import { assetVariant, type ArchiveVariant } from "@/utils/tabletop/model/tokenVariants";
import { flag, freeText, list, looseNumber } from "@/utils/schema";
import type {
  CharacterData,
  CharacterVitals,
  ContentRef,
  InventoryItem,
  ItemKind,
  ItemUpgrade,
  RitualRef,
  SheetAttack,
} from "@/types/character";
import type { AttributeKey, ClassDef, OrdemCatalog, TrailDef } from "@/types/ordem";

const LONG_TEXT = 100_000;
const MAX_ENTRIES = 500;
const NAME_LIMIT = 160;
const PLAYER_LIMIT = 120;
const UNNAMED = "Agente sem nome";
const UNNAMED_ENTRY = "Sem nome";
const NEX_PREFIX = /^NEX\s*\d+%\s*-\s*/i;
const NEX_PER_LEVEL = 5;
const DICE_AND_MORE = /^(\s*\d*d\d+(?:\s*[+-]\s*\d+(?!\d*\s*d))?)\s*\+\s*(.*d\d+.*)$/i;

const numberAsText = (value: unknown) => (typeof value === "number" ? String(value) : value);
const words = z.preprocess(
  numberAsText,
  freeText(LONG_TEXT).transform((value) => value.trim()),
);
const blankAsMissing = (value: unknown) => (value === "" || value === null ? undefined : value);
const count = (fallback: number) => z.preprocess(blankAsMissing, looseNumber(fallback));
const optionalCount = z.preprocess(blankAsMissing, z.coerce.number().optional().catch(undefined));
const named = {
  name: words.transform((value) => value || UNNAMED_ENTRY),
  description: words,
  pictureURL: words,
};
const weaponStats = {
  damage: words,
  criticalRange: count(20),
  criticalMult: count(2),
  damageType: words,
  range: words,
};

const crisAttack = z.object({
  ...named,
  ...weaponStats,
  attackBonus: count(0),
  damageAttribute: words,
  extraDamage: words,
  skillUsed: words,
});

const crisRitual = z.object({
  ...named,
  circle: count(0),
  execution: words,
  range: words,
  target: words,
  area: words,
  duration: words,
  effect: words,
  element: words,
  save: words,
  normalDice: words,
  discenteDice: words,
  verdadeiroDice: words,
});

const crisItem = z.object({
  ...named,
  ...weaponStats,
  secondaryDamage: words,
  handling: words,
  type: words,
  proficiencie: words,
  ammunitionName: words,
  itemType: words,
  category: words,
  slots: count(1),
  equipped: flag(false),
  defense: count(0),
  element: words,
  mods: list(z.object(named), MAX_ENTRIES),
});

const crisSkill = z.object({
  name: words,
  attribute: words,
  trainingDegree: count(0),
  otherBonus: count(0),
});

const withDefault = <T extends z.ZodType>(schema: T) => schema.catch(() => schema.parse({}));

export const crisSheetSchema = z.object({
  name: words,
  player: words,
  sheetPictureURL: words,
  sheetPictureHurtURL: words,
  sheetPictureDyingURL: words,
  sheetPictureDisturbedURL: words,
  sheetPictureCrazyURL: words,
  className: words,
  statsClass: words,
  backgroundName: words,
  nex: words,
  attributes: withDefault(
    z.object({ str: count(1), dex: count(1), con: count(1), int: count(1), pre: count(1) }),
  ),
  currentPv: count(0),
  maxPv: count(0),
  currentPe: count(0),
  maxPe: count(0),
  currentSan: count(0),
  maxSan: count(0),
  currentPd: count(0),
  maxPd: count(0),
  isPdOn: flag(false),
  skills: list(crisSkill, MAX_ENTRIES),
  attacks: list(crisAttack, MAX_ENTRIES),
  powers: list(z.object(named), MAX_ENTRIES),
  rituals: list(crisRitual, MAX_ENTRIES),
  inventory: list(crisItem, MAX_ENTRIES),
  prestigePoints: count(0),
  patent: words,
  resistencias: z.record(z.string(), z.unknown()).catch({}),
  resistances: words,
  imunidades: list(words, MAX_ENTRIES),
  vulnerabilidades: list(words, MAX_ENTRIES),
  proficiencies: words,
  protectionDefense: optionalCount,
  bonusDefense: optionalCount,
  currentProtection: words,
  block: optionalCount,
  evade: optionalCount,
  movement: optionalCount,
  isNexLevelOn: flag(false),
  nexString: words,
  peTurn: words,
  ritualsDc: count(0),
  creditsLimit: words,
  maxLoad: count(0),
  description: withDefault(
    z.object({
      physical: words,
      personal: words,
      history: words,
      goal: words,
      anotation: words,
    }),
  ),
});

export type CrisSheet = z.output<typeof crisSheetSchema>;
type CrisAttack = z.output<typeof crisAttack>;
type CrisRitual = z.output<typeof crisRitual>;
type CrisItem = z.output<typeof crisItem>;
type CrisPower = CrisSheet["powers"][number];

export interface CrisImport {
  name: string;
  playerName: string | null;
  data: CharacterData;
  extras: string[];
  pictures: string[];
}

type SavedPictures = ReadonlyMap<string, string>;

export interface PreviewEntry {
  name: string;
  from: "livro" | "jogador";
  count: number;
}

interface ImportPreview {
  abilities: PreviewEntry[];
  items: PreviewEntry[];
  itemCount: number;
  hasRituals: boolean;
  facts: Array<{ label: string; value: string }>;
}

const ITEM_KINDS: Record<string, ItemKind> = {
  weapon: "arma",
  ammunition: "municao",
  protection: "protecao",
  misc: "geral",
  cursedItem: "amaldicoado",
};

const byName = <T extends { name: string }>(entries: readonly T[], name: string) =>
  entries.find((entry) => sameText(entry.name, name)) ?? null;

const refOf = (def: { id: string; name: string }): ContentRef => ({ id: def.id, label: def.name });

const attributeKey = (label: string): AttributeKey | undefined =>
  attributeList.find((entry) => sameText(entry.label, label) || sameText(entry.short, label))?.key;

const skillOf = (label: string) => skillList.find((skill) => sameText(skill.label, label)) ?? null;

const elementKey = (label: string) =>
  elements.find((element) => sameText(element.label, label))?.value ?? "";

const abilityName = (name: string) => name.replace(NEX_PREFIX, "").trim();

const ownText = (text: string) => (text && !isCrisStandardText(text) ? text : "");

const lines = (...parts: string[]) => parts.filter(Boolean).join("\n");

function findTrail(sheet: CrisSheet, klass: ClassDef | null, catalog: OrdemCatalog) {
  const names = sheet.powers
    .filter((power) => NEX_PREFIX.test(power.name) || !byName(catalog.powers, power.name))
    .map((power) => abilityName(power.name));
  const hasAbility = (trail: TrailDef) =>
    trail.abilities.some((ability) => names.some((name) => sameText(ability.name, name)));
  return catalog.trailsForClass(klass?.id ?? null).find(hasAbility) ?? null;
}

function importPower(power: CrisPower, klass: ClassDef | null, catalog: OrdemCatalog): ContentRef {
  const name = abilityName(power.name) || power.name;
  const classPowers = catalog.powers.filter(({ classId }) => classId === klass?.id);
  const def = byName(classPowers, name) ?? byName(catalog.powers, name);
  return def
    ? { ...refOf(def), description: ownText(power.description) }
    : { id: createId("poder"), label: name, description: power.description };
}

const distinct = (values: string[]) => [...new Set(values.filter(Boolean))];

const statePictures = (sheet: CrisSheet) =>
  distinct([
    sheet.sheetPictureHurtURL,
    sheet.sheetPictureDyingURL,
    sheet.sheetPictureDisturbedURL,
    sheet.sheetPictureCrazyURL,
  ]);

function importTokenVariants(sheet: CrisSheet, saved: SavedPictures): ArchiveVariant[] {
  const states = statePictures(sheet).filter((address) => saved.has(address));
  const shown = states.length > 0 ? [sheet.sheetPictureURL, ...states] : [];
  return distinct(shown.map((address) => saved.get(address) ?? "")).map(assetVariant);
}

function ritualStats(ritual: CrisRitual): Partial<RitualRef> {
  return {
    execution: ritual.execution,
    range: ritual.range,
    target: ritual.target,
    area: ritual.area,
    duration: ritual.duration,
    resistance: ritual.save,
  };
}

function hasStandardStats(ritual: CrisRitual): boolean {
  const { name, execution, range, target, area, duration, save } = ritual;
  return isCrisStandardText([name, execution, range, target, area, duration, save].join());
}

function importRitual(ritual: CrisRitual, catalog: OrdemCatalog): RitualRef {
  const def = byName(catalog.rituals, ritual.name);
  const dice = {
    dice: ritual.normalDice,
    diceDiscente: ritual.discenteDice,
    diceTrue: ritual.verdadeiroDice,
  };
  if (def) {
    return {
      ...refOf(def),
      ...dice,
      ...(hasStandardStats(ritual) ? {} : ritualStats(ritual)),
      description: ownText(ritual.description),
    };
  }
  return {
    id: `${elementKey(ritual.element)}:${createId("ritual")}`,
    label: ritual.name,
    description: lines(ritual.description, ritual.effect && `Efeito: ${ritual.effect}`),
    circle: ritual.circle,
    ...ritualStats(ritual),
    ...dice,
  };
}

function splitDamage(attack: CrisAttack) {
  const extra = attack.extraDamage === "0" ? "" : attack.extraDamage;
  const [, first, rest] = DICE_AND_MORE.exec(attack.damage) ?? [];
  return first && rest
    ? { damage: first.trim(), extraDamage: [rest.trim(), extra].filter(Boolean).join("+") }
    : { damage: attack.damage, extraDamage: extra };
}

function importAttack(attack: CrisAttack, catalog: OrdemCatalog): SheetAttack {
  const weapon = byName(catalog.weapons, attack.name);
  return {
    ...(weapon ? attackFromWeapon(weapon) : { id: createId("atk") }),
    ...splitDamage(attack),
    name: attack.name,
    bonus: attack.attackBonus,
    notes: weapon ? ownText(attack.description) : attack.description,
    critical: attack.criticalRange,
    multiplier: attack.criticalMult,
    damageType: attack.damageType,
    range: attack.range,
    skill: skillOf(attack.skillUsed)?.key ?? "",
    damageAttribute: attributeKey(attack.damageAttribute),
  };
}

function catalogBase(item: CrisItem, catalog: OrdemCatalog): InventoryItem | null {
  const weapon = byName(catalog.weapons, item.name);
  if (weapon) {
    return weaponItem(weapon);
  }
  const def = byName(catalog.items, item.name);
  return def ? catalogItem(def) : null;
}

function weaponSummary(item: CrisItem): string {
  if (item.itemType !== "weapon") {
    return "";
  }
  const parts = [
    item.damage && `Dano ${item.damage}`,
    item.secondaryDamage && `Dano secundário ${item.secondaryDamage}`,
    `Crítico ${item.criticalRange}/x${item.criticalMult}`,
    item.damageType,
    item.range,
    item.type,
    item.handling,
    item.proficiencie,
    item.ammunitionName && `Munição: ${item.ammunitionName}`,
  ];
  return parts.filter(Boolean).join(" · ");
}

function importUpgrades(item: CrisItem, kind: ItemKind, catalog: OrdemCatalog): ItemUpgrade[] {
  const targets = ITEM_UPGRADE_TARGETS[kind];
  const fitting = catalog.upgrades.filter((upgrade) => targets.includes(upgrade.target));
  return item.mods.map((mod) => {
    const def = byName(fitting, mod.name);
    return def
      ? { id: def.id, name: def.name, description: ownText(mod.description) || def.description }
      : { id: null, name: mod.name, description: mod.description };
  });
}

function freeItem(item: CrisItem): InventoryItem {
  return {
    uid: createId("item"),
    source: { kind: "free" },
    name: item.name,
    slots: item.slots,
    quantity: 1,
    category: item.category,
    notes: "",
    equipped: item.equipped,
    element: elementKey(item.element),
  };
}

function importItem(item: CrisItem, sheet: CrisSheet, catalog: OrdemCatalog): InventoryItem {
  const base = catalogBase(item, catalog);
  const kind = ITEM_KINDS[item.itemType] ?? "geral";
  const hasAttack = byName(sheet.attacks, item.name) !== null;
  return {
    ...(base ?? freeItem(item)),
    notes: base
      ? lines(ownText(item.description) || base.notes, hasAttack ? "" : weaponSummary(item))
      : lines(item.description, weaponSummary(item)),
    name: item.name,
    slots: item.slots,
    category: item.category,
    equipped: item.equipped,
    defense: item.defense || (base?.defense ?? 0),
    upgrades: importUpgrades(item, kind, catalog),
    kind,
  };
}

function importSkills(sheet: CrisSheet) {
  const skills: CharacterData["skills"] = {};
  const skillAttributes: CharacterData["skillAttributes"] = {};
  for (const entry of sheet.skills) {
    const skill = skillOf(entry.name);
    if (!skill) {
      continue;
    }
    skills[skill.key] = { trained: entry.trainingDegree, other: entry.otherBonus };
    const attribute = attributeKey(entry.attribute);
    if (attribute && !sameText(entry.attribute, skill.attribute)) {
      skillAttributes[skill.key] = attribute;
    }
  }
  return { skills, skillAttributes };
}

function vitalBonus(
  sheet: CrisSheet,
  klass: ClassDef | null,
  data: CharacterData,
  catalog: OrdemCatalog,
): CharacterVitals {
  const base = klass
    ? classVitals(klass, data.attributes, data.progression.nex, catalog.nexLevels)
    : null;
  const beyondClass = (max: number, fromClass: number | null | undefined) =>
    max > 0 ? max - (fromClass ?? 0) : 0;
  return {
    pv: beyondClass(sheet.maxPv, base?.pv),
    pe: beyondClass(sheet.maxPe, base?.pe),
    san: beyondClass(sheet.maxSan, base?.san),
    pd: beyondClass(sheet.maxPd, base?.pd),
  };
}

const withoutAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");

function writtenResistances(text: string) {
  const plain = withoutAccents(text);
  return RESISTANCE_TYPES.map((type) => ({
    type,
    value: new RegExp(`${withoutAccents(type)}\\s*:?\\s*\\+?(\\d+)`, "i").exec(plain)?.[1],
  }));
}

function importResistances(sheet: CrisSheet, data: CharacterData) {
  const taken = new Set(itemResistances(data).map((entry) => entry.type));
  const marked = Object.entries(sheet.resistencias).map(([type, value]) => ({
    type: RESISTANCE_TYPES.find((known) => sameText(known, type)) ?? type,
    value,
  }));
  return [...marked, ...writtenResistances(sheet.resistances)].flatMap(({ type, value }) => {
    const amount = Number(value);
    if (!(amount > 0) || taken.has(type)) {
      return [];
    }
    taken.add(type);
    return [{ type, value: amount }];
  });
}

function defenseBonus(sheet: CrisSheet, data: CharacterData): number {
  const { protectionDefense, bonusDefense, attributes } = sheet;
  return protectionDefense === undefined && bonusDefense === undefined
    ? 0
    : BASE_DEFENSE +
        attributes.dex +
        (protectionDefense ?? 0) +
        (bonusDefense ?? 0) -
        defense(data);
}

function importNex(sheet: CrisSheet): number {
  const value = Number.parseInt(sheet.nex, 10);
  return sheet.isNexLevelOn && !sheet.nex.includes("%") ? value * NEX_PER_LEVEL : value;
}

function importRank(sheet: CrisSheet, catalog: OrdemCatalog): string | null {
  const rank = byName(catalog.patentes, sheet.patent);
  const earned = patenteForPrestige(catalog.patentes, sheet.prestigePoints);
  return rank && rank.id !== earned?.id ? rank.id : null;
}

export function crisToCharacter(
  sheet: CrisSheet,
  catalog: OrdemCatalog,
  savedPictures: SavedPictures = new Map(),
): CrisImport {
  const klass =
    byName(catalog.classes, sheet.className) ?? byName(catalog.classes, sheet.statsClass);
  const origin = byName(catalog.origins, sheet.backgroundName);
  const trail = findTrail(sheet, klass, catalog);
  const known = [...(klass?.abilities ?? []), ...(trail?.abilities ?? [])];
  const isKnown = (name: string) => byName(known, name) !== null;
  const customAbilities = sheet.powers
    .map(({ name, description }) => ({
      name: abilityName(name),
      description: ownText(description),
    }))
    .filter(({ name, description }) => description && isKnown(name));
  const chosenPowers = sheet.powers.filter(({ name }) => !isKnown(abilityName(name) || name));
  const pictured = [...chosenPowers, ...sheet.rituals, ...sheet.attacks, ...sheet.inventory];
  const pictureOf = ({ pictureURL }: { pictureURL: string }) => {
    const imageAssetId = savedPictures.get(pictureURL);
    return imageAssetId ? { imageAssetId } : {};
  };

  const draft: CharacterData = {
    ...emptyCharacterData(),
    identity: {
      player: sheet.player,
      appearance: sheet.description.physical,
      personality: sheet.description.personal,
      background: sheet.description.history,
      objective: sheet.description.goal,
      notes: "",
    },
    attributes: {
      agi: sheet.attributes.dex,
      for: sheet.attributes.str,
      int: sheet.attributes.int,
      pre: sheet.attributes.pre,
      vig: sheet.attributes.con,
    },
    origin: origin && refOf(origin),
    klass: klass && refOf(klass),
    trail: trail && refOf(trail),
    progression: { nex: importNex(sheet) },
    ...importSkills(sheet),
    vitals: {
      pv: sheet.currentPv,
      pe: sheet.currentPe,
      san: sheet.currentSan,
      pd: sheet.currentPd,
    },
    resource: sheet.isPdOn ? "pd" : "pe-san",
    powers: chosenPowers.map((power) => ({
      ...importPower(power, klass, catalog),
      ...pictureOf(power),
    })),
    rituals: sheet.rituals.map((ritual) => ({
      ...importRitual(ritual, catalog),
      ...pictureOf(ritual),
    })),
    attacks: sheet.attacks.map((attack) => ({
      ...importAttack(attack, catalog),
      ...pictureOf(attack),
    })),
    tokenVariants: importTokenVariants(sheet, savedPictures),
  };
  const converted = normalizeCharacter({
    ...draft,
    vitalBonus: vitalBonus(sheet, klass, normalizeCharacter(draft).data, catalog),
    inventory: {
      ...draft.inventory,
      prestige: sheet.prestigePoints,
      rank: importRank(sheet, catalog),
      items: sheet.inventory.map((item) => ({
        ...importItem(item, sheet, catalog),
        ...pictureOf(item),
      })),
    },
  }).data;
  const data = normalizeCharacter({
    ...converted,
    defenses: {
      resistances: importResistances(sheet, converted),
      bonus: defenseBonus(sheet, converted),
    },
  }).data;
  const extras = crisExtras({ sheet, data, catalog, customAbilities });

  return {
    name: sheet.name.slice(0, NAME_LIMIT) || UNNAMED,
    playerName: sheet.player.slice(0, PLAYER_LIMIT) || null,
    data: { ...data, identity: { ...data.identity, notes: crisNotes(sheet, extras) } },
    extras,
    pictures: distinct([...statePictures(sheet), ...pictured.map(({ pictureURL }) => pictureURL)]),
  };
}

const originOf = (fromBook: boolean): PreviewEntry["from"] => (fromBook ? "livro" : "jogador");

function tally(entries: ReadonlyArray<Omit<PreviewEntry, "count">>): PreviewEntry[] {
  const grouped = new Map<string, PreviewEntry>();
  for (const entry of entries) {
    const key = `${entry.from}:${entry.name}`;
    const found = grouped.get(key);
    if (found) {
      found.count += 1;
    } else {
      grouped.set(key, { ...entry, count: 1 });
    }
  }
  return [...grouped.values()];
}

function previewFacts(data: CharacterData): ImportPreview["facts"] {
  const trained = skillList
    .filter((skill) => (data.skills[skill.key]?.trained ?? 0) > 0)
    .map((skill) => `${skill.label} ${formatModifier(skillBonus(data, skill))}`);
  const resisted = resistances(data).map((entry) => `${entry.type} ${entry.value}`);
  return [
    { label: "Defesa", value: String(defense(data)) },
    { label: "Perícias treinadas", value: trained.join(", ") },
    { label: "Resistências", value: resisted.join(", ") },
  ].filter((fact) => fact.value !== "");
}

export function importPreview(
  { data, pictures }: CrisImport,
  catalog: OrdemCatalog,
): ImportPreview {
  const abilities = [
    ...data.powers.map((power) => ({
      name: power.label,
      from: originOf(Boolean(catalog.findPower(power.id))),
    })),
    ...data.rituals.map((ritual) => ({
      name: ritual.label,
      from: originOf(Boolean(catalog.findRitual(ritual.id))),
    })),
    ...data.attacks.map((attack) => ({
      name: attack.name,
      from: originOf(Boolean(byName(catalog.weapons, attack.name))),
    })),
  ];
  const items = data.inventory.items.map((item) => ({
    name: item.name,
    from: originOf(item.source.kind !== "free"),
  }));
  return {
    abilities: tally(abilities),
    items: tally(items),
    itemCount: items.length,
    hasRituals: data.rituals.length > 0,
    facts: [
      ...previewFacts(data),
      ...(pictures.length > 0
        ? [{ label: "Outras imagens", value: `${pictures.length}, além da foto do personagem` }]
        : []),
    ],
  };
}
