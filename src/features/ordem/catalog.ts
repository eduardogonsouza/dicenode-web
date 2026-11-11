import { z } from "zod";
import { flag, list, looseNumber } from "@/lib/schema";
import { ATTRIBUTE_KEYS } from "./skills";
import type {
  CatalogEntry,
  ClassDef,
  NexRow,
  OrdemCatalog,
  OriginDef,
  PatenteDef,
  PowerDef,
  TrailDef,
} from "@/types/ordem";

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

const ability = z.object({ name: words, description: prose, rules: wordList, stage: count });

const originData = z.object({ description: prose, grants: list(grant, Number.POSITIVE_INFINITY) });

const classData = z.object({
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
});

const powerData = z.object({
  classId: optionalId,
  kind: words.transform((value) => value || "poder"),
  description: prose,
  rules: wordList,
  prerequisites: words,
  repeatable: flag(false),
  referencePowerId: optionalId,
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

export function breakBullets(text: string) {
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

  const originIndex = index(origins);
  const classIndex = index(classes);
  const powerIndex = index(powers);
  const trailIndex = index(trails);
  const patenteIndex = index(patentes);

  return {
    origins,
    classes,
    powers,
    trails,
    patentes,
    nexLevels,
    powerIds: new Set(powerIndex.keys()),
    itemIds: new Set<string>(),
    findOrigin: (id) => (id ? (originIndex.get(id) ?? null) : null),
    findClass: (id) => (id ? (classIndex.get(id) ?? null) : null),
    findPower: (id) => (id ? (powerIndex.get(id) ?? null) : null),
    findTrail: (id) => (id ? (trailIndex.get(id) ?? null) : null),
    findPatente: (id) => (id ? (patenteIndex.get(id) ?? null) : null),
    trailsForClass: (classId) =>
      classId ? trails.filter((trail) => trail.classId === classId) : [],
  };
}

export const EMPTY_CATALOG: OrdemCatalog = buildOrdemCatalog([]);
