import { asRecord, readNumeric, readString, readStrings } from "@/domain/read";
import type { ClassDef, NexRow, OriginDef, PatenteDef, PowerDef, TrailDef } from "./types";

export interface CatalogEntry {
  id: string;
  kind: string;
  slug: string;
  name: string;
  source: string;
  ownerId: string | null;
  campaignId: string | null;
  data: Record<string, unknown>;
}

export interface OrdemCatalog {
  origins: OriginDef[];
  classes: ClassDef[];
  powers: PowerDef[];
  trails: TrailDef[];
  patentes: PatenteDef[];
  nexLevels: NexRow[];
  powerIds: Set<string>;
  itemIds: Set<string>;
  findOrigin: (id: string | null | undefined) => OriginDef | null;
  findClass: (id: string | null | undefined) => ClassDef | null;
  findPower: (id: string | null | undefined) => PowerDef | null;
  findTrail: (id: string | null | undefined) => TrailDef | null;
  findPatente: (id: string | null | undefined) => PatenteDef | null;
  trailsForClass: (classId: string | null | undefined) => TrailDef[];
}

function toOrigin(entry: CatalogEntry): OriginDef {
  return {
    id: entry.slug,
    name: entry.name,
    description: readString(entry.data.description),
    source: entry.source,
    grants: Array.isArray(entry.data.grants) ? (entry.data.grants as OriginDef["grants"]) : [],
  };
}

function toClass(entry: CatalogEntry): ClassDef {
  const data = entry.data;
  const skills = asRecord(data.skills);

  return {
    id: entry.slug,
    name: entry.name,
    tagline: readString(data.tagline),
    paragraphs: readStrings(data.paragraphs),
    progression:
      data.progression === "nex" || data.progression === "stage" ? data.progression : "none",
    pv: data.pv as ClassDef["pv"],
    pe: data.pe as ClassDef["pe"],
    san: data.san as ClassDef["san"],
    pd: (data.pd ?? null) as ClassDef["pd"],
    skills: {
      trained: readStrings(skills.trained),
      choices: Array.isArray(skills.choices)
        ? (skills.choices as ClassDef["skills"]["choices"])
        : [],
      freeBase: readNumeric(skills.freeBase, 0),
      freeUsesIntellect: skills.freeUsesIntellect === true,
    },
    proficiencies: readStrings(data.proficiencies),
    abilities: Array.isArray(data.abilities) ? (data.abilities as ClassDef["abilities"]) : [],
  };
}

function toPower(entry: CatalogEntry): PowerDef {
  return {
    id: entry.slug,
    name: entry.name,
    classId: typeof entry.data.classId === "string" ? entry.data.classId : null,
    kind: readString(entry.data.kind) || "poder",
    description: readString(entry.data.description),
    rules: readStrings(entry.data.rules),
    prerequisites: readString(entry.data.prerequisites),
    repeatable: entry.data.repeatable === true,
    referencePowerId:
      typeof entry.data.referencePowerId === "string" ? entry.data.referencePowerId : null,
  };
}

function toTrail(entry: CatalogEntry): TrailDef {
  return {
    id: entry.slug,
    name: entry.name,
    classId: typeof entry.data.classId === "string" ? entry.data.classId : null,
    description: readString(entry.data.description),
    abilities: Array.isArray(entry.data.abilities)
      ? (entry.data.abilities as TrailDef["abilities"])
      : [],
  };
}

function toPatente(entry: CatalogEntry): PatenteDef {
  return {
    id: entry.slug,
    name: entry.name,
    order: readNumeric(entry.data.order, 0),
    minPrestige: readNumeric(entry.data.minPrestige, 0),
    creditLimit: readString(entry.data.creditLimit),
    itemLimits: asRecord(entry.data.itemLimits) as Record<string, number>,
  };
}

function toNexRow(entry: CatalogEntry): NexRow {
  return {
    nex: readNumeric(entry.data.nex, 0),
    level: readNumeric(entry.data.level, 0),
    effortLimit: readNumeric(entry.data.effortLimit, 0),
  };
}

function index<T extends { id: string }>(entries: T[]): Map<string, T> {
  return new Map(entries.map((entry) => [entry.id, entry]));
}

export function buildOrdemCatalog(entries: CatalogEntry[]): OrdemCatalog {
  const byKind = (kind: string) => entries.filter((entry) => entry.kind === kind);

  const origins = byKind("origin").map(toOrigin);
  const classes = byKind("class").map(toClass);
  const powers = byKind("power").map(toPower);
  const trails = byKind("trail").map(toTrail);
  const patentes = byKind("patente")
    .map(toPatente)
    .sort((a, b) => a.order - b.order);
  const nexLevels = byKind("nex")
    .map(toNexRow)
    .sort((a, b) => a.nex - b.nex);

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
