import { z } from "zod";
import { flag, list, looseNumber } from "@/utils/schema";
import { ATTRIBUTE_KEYS } from "./skills";
import type {
  CatalogEntry,
  ClassDef,
  ClassStep,
  ConditionDef,
  ItemDef,
  NexRow,
  OrdemCatalog,
  OriginDef,
  PatenteDef,
  PowerDef,
  RitualDef,
  TrailDef,
  UpgradeDef,
  WeaponDef,
} from "@/types/ordem";

export const CAMPAIGN_SOURCE = "campanha";

export const ONLY_HERE = "Só nesta mesa";

export const isOnlyHere = (source: string | undefined) => source === CAMPAIGN_SOURCE;

export function campaignFirst<T extends { source?: string }>(items: readonly T[]): T[] {
  return [
    ...items.filter((item) => isOnlyHere(item.source)),
    ...items.filter((item) => !isOnlyHere(item.source)),
  ];
}

const words = z.string().catch("");
const prose = words.transform(breakBullets);
const wordList = list(z.string(), Number.POSITIVE_INFINITY);
const count = looseNumber(0);
const optionalId = z.string().nullable().catch(null);

const grant = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("skill-trained"), skill: z.string() }),
  z.object({ kind: z.literal("skill-choice"), from: wordList, count }),
  z.object({ kind: z.literal("power"), powerId: z.string() }),
  z.object({ kind: z.literal("item"), itemId: z.string() }),
]);

const vital = z.object({
  base: count,
  perNex: count,
  attribute: z.enum(ATTRIBUTE_KEYS).nullable().catch(null),
  attributeInGain: flag(false),
});

const ability = z.object({
  name: words,
  description: prose,
  rules: wordList,
  stage: count,
  extra: z.object({ custo_pe: count }).catch({ custo_pe: 0 }),
});

const nexStep = z
  .object({ habilidades: wordList, nex_percentual: count })
  .transform(({ habilidades, nex_percentual }) => ({ nex: nex_percentual, gains: habilidades }));

const originData = z.object({ description: prose, grants: list(grant, Number.POSITIVE_INFINITY) });

export const leadWord = (name: string) =>
  name.trim().split(/\s+/)[0]?.toLocaleLowerCase("pt-BR") ?? "";

const unlockNex = (steps: ClassStep[], name: string) =>
  steps.find((step) => step.gains.some((gain) => leadWord(gain) === leadWord(name)))?.nex ?? 0;

const classData = z
  .object({
    tagline: words,
    paragraphs: wordList,
    progression: z.enum(["nex", "stage", "none"]).catch("none"),
    pv: vital,
    pe: vital,
    san: vital,
    pd: vital.nullable().catch(null),
    skills: z
      .object({
        trained: wordList,
        choices: list(z.object({ from: wordList, count }), Number.POSITIVE_INFINITY),
        freeBase: count,
        freeUsesIntellect: flag(false),
      })
      .catch({ trained: [], choices: [], freeBase: 0, freeUsesIntellect: false }),
    proficiencies: wordList,
    abilities: list(ability, Number.POSITIVE_INFINITY),
    nexTable: list(nexStep, Number.POSITIVE_INFINITY),
  })
  .transform(({ nexTable, abilities, ...klass }) => ({
    ...klass,
    abilities: abilities.map((entry) => ({ ...entry, nex: unlockNex(nexTable, entry.name) })),
    steps: nexTable.sort((a, b) => a.nex - b.nex),
  }));

const powerData = z.object({
  classId: optionalId,
  kind: words.transform((value) => value || "poder"),
  description: prose,
  rules: wordList,
  prerequisites: words,
  repeatable: flag(false),
  cost: words,
  referencePowerId: optionalId,
  imageAssetId: optionalId,
});

const trailData = z.object({
  classId: optionalId,
  description: prose,
  abilities: list(ability.extend({ nex: count }), Number.POSITIVE_INFINITY),
});

const patenteData = z.object({
  order: count,
  minPrestige: count,
  creditLimit: words,
  itemLimits: z.record(z.string(), count).catch({}),
});

const nexData = z.object({ nex: count, level: count, effortLimit: count });

const weaponData = z.object({
  proficiency: words,
  grip: words,
  purpose: words,
  category: count,
  damage: words,
  critical: words,
  range: words,
  damageType: words,
  slots: count,
  note: words,
  imageAssetId: optionalId,
});
const itemData = z.object({
  itemKind: z.enum(["geral", "protecao", "municao", "amaldicoado"]).catch("geral"),
  category: count,
  slots: count,
  defense: count,
  element: words,
  description: prose,
  imageAssetId: optionalId,
});

const upgradeData = z.object({
  type: z.enum(["modificacao", "maldicao"]).catch("modificacao"),
  target: z.enum(["arma", "municao", "protecao", "acessorio"]).catch("arma"),
  element: words,
  description: prose,
});

const conditionData = z.object({ group: words, description: prose });

const ritualData = z.object({
  circle: count,
  element: words,
  execution: words,
  range: words,
  target: words,
  duration: words,
  resistance: words,
  description: prose,
  upgrades: wordList,
  symbol: words,
  imageAssetId: optionalId,
});

function definitions<T extends z.ZodType<object>>(entries: CatalogEntry[], kind: string, data: T) {
  return entries.flatMap((entry) => {
    const parsed = data.safeParse(entry.data);
    return entry.kind === kind && parsed.success
      ? [{ id: entry.slug, name: entry.name, source: entry.source, ...parsed.data }]
      : [];
  });
}

function index<T extends { id: string }>(entries: T[]): Map<string, T> {
  return new Map(entries.map((entry) => [entry.id, entry]));
}

function breakBullets(text: string) {
  return text.replace(/\s+b\s+(?=\p{Lu})/gu, "\n• ");
}

export function buildOrdemCatalog(entries: CatalogEntry[]): OrdemCatalog {
  const origins: OriginDef[] = definitions(entries, "origin", originData);
  const classes: ClassDef[] = definitions(entries, "class", classData);
  const powers: PowerDef[] = definitions(entries, "power", powerData);
  const trails: TrailDef[] = definitions(entries, "trail", trailData);
  const patentes: PatenteDef[] = definitions(entries, "patente", patenteData).sort(
    (a, b) => a.order - b.order,
  );
  const nexLevels: NexRow[] = definitions(entries, "nex", nexData).sort((a, b) => a.nex - b.nex);
  const weapons: WeaponDef[] = definitions(entries, "weapon", weaponData);
  const items: ItemDef[] = definitions(entries, "item", itemData);
  const upgrades: UpgradeDef[] = definitions(entries, "upgrade", upgradeData).sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR"),
  );
  const conditions: ConditionDef[] = definitions(entries, "condition", conditionData).sort((a, b) =>
    a.name.localeCompare(b.name, "pt-BR"),
  );
  const rituals: RitualDef[] = definitions(entries, "ritual", ritualData).sort(
    (a, b) => a.circle - b.circle || a.name.localeCompare(b.name, "pt-BR"),
  );

  const originIndex = index(origins);
  const classIndex = index(classes);
  const powerIndex = index(powers);
  const trailIndex = index(trails);
  const patenteIndex = index(patentes);
  const weaponIndex = index(weapons);
  const ritualIndex = index(rituals);
  const upgradeIndex = index(upgrades);
  const conditionIndex = index(conditions);

  return {
    origins,
    classes,
    powers,
    trails,
    patentes,
    weapons,
    items,
    rituals,
    upgrades,
    conditions,
    nexLevels,
    powerIds: new Set(powerIndex.keys()),
    itemIds: new Set<string>(),
    findOrigin: (id) => (id ? (originIndex.get(id) ?? null) : null),
    findClass: (id) => (id ? (classIndex.get(id) ?? null) : null),
    findPower: (id) => (id ? (powerIndex.get(id) ?? null) : null),
    findTrail: (id) => (id ? (trailIndex.get(id) ?? null) : null),
    findPatente: (id) => (id ? (patenteIndex.get(id) ?? null) : null),
    findWeapon: (id) => (id ? (weaponIndex.get(id) ?? null) : null),
    findRitual: (id) => (id ? (ritualIndex.get(id) ?? null) : null),
    findUpgrade: (id) => (id ? (upgradeIndex.get(id) ?? null) : null),
    findCondition: (id) => (id ? (conditionIndex.get(id) ?? null) : null),
    trailsForClass: (classId) =>
      classId ? trails.filter((trail) => trail.classId === classId) : [],
  };
}

export const EMPTY_CATALOG: OrdemCatalog = buildOrdemCatalog([]);
