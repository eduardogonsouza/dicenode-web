import { z } from "zod";
import { createId } from "@/utils/id";
import { emptyCharacterData, normalizeCharacter } from "@/utils/character/normalize";
import { attackFromWeapon, weaponItem, catalogItem } from "@/utils/characters/sheet";
import { classVitals } from "@/utils/ordem/rules";
import { attributes as attributeList, skills as skillList } from "@/utils/ordem/skills";
import { sameText } from "@/utils/search";
import { flag, freeText, list, looseNumber } from "@/utils/schema";
import type {
  CharacterData,
  CharacterVitals,
  ContentRef,
  InventoryItem,
  ItemKind,
  RitualRef,
  SheetAttack,
} from "@/types/character";
import type { AttributeKey, ClassDef, OrdemCatalog, TrailDef } from "@/types/ordem";

const LONG_TEXT = 20_000;
const MAX_ENTRIES = 500;
const NOTES_LIMIT = 20_000;
const PLAYER_LIMIT = 120;
const UNNAMED = "Agente sem nome";
const NEX_PREFIX = /^NEX\s*\d+%\s*-\s*/i;

const words = freeText(LONG_TEXT).transform((value) => value.trim());
const count = (fallback: number) => looseNumber(fallback);
const named = { name: words, description: words };

const crisAttack = z.object({
  ...named,
  attackBonus: count(0),
  damage: words,
  criticalRange: count(20),
  criticalMult: count(2),
  damageType: words,
  damageAttribute: words,
  extraDamage: words,
  range: words,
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
  resistance: words,
});

const crisItem = z.object({
  ...named,
  itemType: words,
  category: z.coerce.string().catch(""),
  slots: count(1),
  equipped: flag(false),
  defense: count(0),
  element: words,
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
  className: words,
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

export interface CrisImport {
  name: string;
  playerName: string | null;
  notes: string;
  data: CharacterData;
  skipped: string[];
}

export interface PreviewEntry {
  name: string;
  from: "livro" | "jogador";
  count: number;
}

export interface ImportPreview {
  abilities: PreviewEntry[];
  items: PreviewEntry[];
  itemCount: number;
  hasRituals: boolean;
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

const abilityName = (name: string) => name.replace(NEX_PREFIX, "").trim();

function findTrail(sheet: CrisSheet, klass: ClassDef | null, catalog: OrdemCatalog) {
  const names = sheet.powers.map((power) => abilityName(power.name));
  const hasAbility = (trail: TrailDef) =>
    trail.abilities.some((ability) => names.some((name) => sameText(ability.name, name)));
  return catalog.trailsForClass(klass?.id ?? null).find(hasAbility) ?? null;
}

function importPowers(sheet: CrisSheet, catalog: OrdemCatalog, known: string[]): ContentRef[] {
  return sheet.powers.flatMap((power) => {
    const name = abilityName(power.name);
    if (!name || known.some((ability) => sameText(ability, name))) {
      return [];
    }
    const def = byName(catalog.powers, name);
    return [
      def ? refOf(def) : { id: createId("poder"), label: name, description: power.description },
    ];
  });
}

function importRitual(ritual: CrisRitual, catalog: OrdemCatalog): RitualRef {
  const def = byName(catalog.rituals, ritual.name);
  if (def) {
    return refOf(def);
  }
  return {
    id: createId("ritual"),
    label: ritual.name,
    description: ritual.description,
    circle: ritual.circle,
    execution: ritual.execution,
    range: ritual.range,
    target: ritual.target,
    area: ritual.area,
    duration: ritual.duration,
    resistance: ritual.resistance,
  };
}

function importAttack(attack: CrisAttack, catalog: OrdemCatalog): SheetAttack {
  const weapon = byName(catalog.weapons, attack.name);
  return {
    ...(weapon ? attackFromWeapon(weapon) : { id: createId("atk") }),
    name: attack.name,
    bonus: attack.attackBonus,
    damage: attack.damage,
    notes: weapon ? "" : attack.description,
    critical: attack.criticalRange,
    multiplier: attack.criticalMult,
    damageType: attack.damageType,
    range: attack.range,
    skill: skillOf(attack.skillUsed)?.key ?? "",
    damageAttribute: attributeKey(attack.damageAttribute),
    extraDamage: attack.extraDamage === "0" ? "" : attack.extraDamage,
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

function freeItem(item: CrisItem): InventoryItem {
  return {
    uid: createId("item"),
    source: { kind: "free" },
    name: item.name,
    slots: item.slots,
    quantity: 1,
    category: item.category,
    notes: item.description,
    equipped: item.equipped,
    defense: item.defense,
    element: item.element.toLowerCase(),
  };
}

function importItem(item: CrisItem, catalog: OrdemCatalog): InventoryItem {
  const base = catalogBase(item, catalog);
  return {
    ...(base ?? freeItem(item)),
    name: item.name,
    slots: item.slots,
    category: item.category,
    equipped: item.equipped,
    kind: ITEM_KINDS[item.itemType] ?? "geral",
  };
}

function importSkills(sheet: CrisSheet, skipped: string[]) {
  const skills: CharacterData["skills"] = {};
  const skillAttributes: CharacterData["skillAttributes"] = {};
  for (const entry of sheet.skills) {
    const skill = skillOf(entry.name);
    if (!skill) {
      skipped.push(`Perícia ${entry.name}`);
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
  return {
    pv: sheet.maxPv - (base?.pv ?? 0),
    pe: sheet.maxPe - (base?.pe ?? 0),
    san: sheet.maxSan - (base?.san ?? 0),
    pd: sheet.maxPd - (base?.pd ?? 0),
  };
}

function resistances(sheet: CrisSheet) {
  return Object.entries(sheet.resistencias).flatMap(([type, value]) => {
    const amount = Number(value);
    return amount > 0 ? [{ type, value: amount }] : [];
  });
}

function matchOrSkip<T extends { id: string; name: string }>(
  entries: readonly T[],
  name: string,
  label: string,
  skipped: string[],
): T | null {
  const def = name ? byName(entries, name) : null;
  if (name && !def) {
    skipped.push(`${label} ${name}`);
  }
  return def;
}

export function crisToCharacter(sheet: CrisSheet, catalog: OrdemCatalog): CrisImport {
  const skipped: string[] = [];
  const klass = matchOrSkip(catalog.classes, sheet.className, "Classe", skipped);
  const origin = matchOrSkip(catalog.origins, sheet.backgroundName, "Origem", skipped);
  const trail = findTrail(sheet, klass, catalog);
  const known = [...(klass?.abilities ?? []), ...(trail?.abilities ?? [])].map((a) => a.name);

  const draft: CharacterData = {
    ...emptyCharacterData(),
    identity: {
      player: sheet.player,
      appearance: sheet.description.physical,
      personality: sheet.description.personal,
      background: sheet.description.history,
      objective: sheet.description.goal,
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
    progression: { nex: Number.parseInt(sheet.nex, 10) },
    ...importSkills(sheet, skipped),
    vitals: {
      pv: sheet.currentPv,
      pe: sheet.currentPe,
      san: sheet.currentSan,
      pd: sheet.currentPd,
    },
    resource: sheet.isPdOn ? "pd" : "pe-san",
    powers: importPowers(sheet, catalog, known),
    rituals: sheet.rituals.map((ritual) => importRitual(ritual, catalog)),
    attacks: sheet.attacks.map((attack) => importAttack(attack, catalog)),
    defenses: { resistances: resistances(sheet) },
  };
  const data = normalizeCharacter({
    ...draft,
    vitalBonus: vitalBonus(sheet, klass, normalizeCharacter(draft).data, catalog),
    inventory: {
      ...draft.inventory,
      prestige: sheet.prestigePoints,
      rank: matchOrSkip(catalog.patentes, sheet.patent, "Patente", skipped)?.id ?? null,
      items: sheet.inventory.map((item) => importItem(item, catalog)),
    },
  }).data;

  return {
    name: sheet.name || UNNAMED,
    playerName: sheet.player.slice(0, PLAYER_LIMIT) || null,
    notes: sheet.description.anotation.slice(0, NOTES_LIMIT),
    data,
    skipped: [...new Set(skipped)],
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

export function importPreview({ data }: CrisImport, catalog: OrdemCatalog): ImportPreview {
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
  };
}
