import type { ATTRIBUTE_KEYS } from "@/utils/ordem/skills";

export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

export type Attribute = "AGI" | "FOR" | "INT" | "PRE" | "VIG";

export interface SkillSpec {
  key: string;
  label: string;
  attribute: Attribute;
  trainedOnly?: boolean;
  loadPenalty?: boolean;
}

export type Grant =
  | { kind: "skill-trained"; skill: string }
  | { kind: "skill-choice"; from: string[]; count: number }
  | { kind: "power"; powerId: string }
  | { kind: "item"; itemId: string };

export interface VitalFormula {
  base: number;
  perNex: number;
  attribute: AttributeKey | null;
  attributeInGain: boolean;
}

export interface OriginDef {
  id: string;
  name: string;
  description: string;
  source: string;
  grants: Grant[];
}

interface ClassSkillRule {
  trained: string[];
  choices: Array<{ from: string[]; count: number }>;
  freeBase: number;
  freeUsesIntellect: boolean;
}

interface ClassAbility {
  name: string;
  description: string;
  rules: string[];
  stage: number;
  nex: number;
  extra?: { custo_pe: number };
}

type ClassProgression = "nex" | "stage" | "none";

export interface ClassDef {
  id: string;
  name: string;
  source: string;
  tagline: string;
  paragraphs: string[];
  progression: ClassProgression;
  pv: VitalFormula;
  pe: VitalFormula;
  san: VitalFormula;
  pd: VitalFormula | null;
  skills: ClassSkillRule;
  proficiencies: string[];
  abilities: ClassAbility[];
  steps: ClassStep[];
}

export interface ClassStep {
  nex: number;
  gains: string[];
}

export interface TrailDef {
  id: string;
  name: string;
  source: string;
  classId: string | null;
  description: string;
  abilities: ClassAbility[];
}

export interface PowerDef {
  id: string;
  name: string;
  classId: string | null;
  kind: string;
  description: string;
  rules: string[];
  prerequisites: string;
  cost?: string;
  repeatable: boolean;
  referencePowerId: string | null;
  source: string;
  imageAssetId: string | null;
}

export interface RitualDef {
  id: string;
  name: string;
  circle: number;
  element: string;
  execution: string;
  range: string;
  target: string;
  duration: string;
  resistance: string;
  description: string;
  upgrades: string[];
  symbol: string;
  source: string;
  imageAssetId: string | null;
}

export interface WeaponDef {
  id: string;
  name: string;
  proficiency: string;
  grip: string;
  purpose: string;
  category: number;
  damage: string;
  critical: string;
  range: string;
  damageType: string;
  slots: number;
  note: string;
  source: string;
  imageAssetId: string | null;
}

export interface ItemDef {
  id: string;
  name: string;
  itemKind: "geral" | "protecao" | "municao" | "amaldicoado";
  category: number;
  slots: number;
  defense: number;
  element: string;
  description: string;
  source: string;
  imageAssetId: string | null;
}

export type UpgradeTarget = "arma" | "municao" | "protecao" | "acessorio";

export interface UpgradeDef {
  id: string;
  name: string;
  type: "modificacao" | "maldicao";
  target: UpgradeTarget;
  element: string;
  description: string;
}

export interface ConditionDef {
  id: string;
  name: string;
  group: string;
  description: string;
}

export interface NexRow {
  nex: number;
  level: number;
  effortLimit: number;
}

export interface PatenteDef {
  id: string;
  name: string;
  order: number;
  minPrestige: number;
  creditLimit: string;
  itemLimits: Record<string, number>;
}

export interface GrantOutcome {
  trained: string[];
  choices: Array<{ from: SkillSpec[]; count: number }>;
  powers: string[];
  items: string[];
  unresolved: string[];
}

export interface ClassVitals {
  pv: number;
  pe: number;
  san: number;
  pd: number | null;
}

export interface CatalogEntry {
  id: string;
  kind: string;
  slug: string;
  name: string;
  source: string;
  ownerId: string | null;
  campaignId: string | null;
  draft?: boolean;
  data: Record<string, unknown>;
}

export interface OrdemCatalog {
  origins: OriginDef[];
  classes: ClassDef[];
  powers: PowerDef[];
  trails: TrailDef[];
  patentes: PatenteDef[];
  weapons: WeaponDef[];
  items: ItemDef[];
  rituals: RitualDef[];
  upgrades: UpgradeDef[];
  conditions: ConditionDef[];
  nexLevels: NexRow[];
  powerIds: Set<string>;
  itemIds: Set<string>;
  findOrigin: (id: string | null | undefined) => OriginDef | null;
  findClass: (id: string | null | undefined) => ClassDef | null;
  findPower: (id: string | null | undefined) => PowerDef | null;
  findTrail: (id: string | null | undefined) => TrailDef | null;
  findPatente: (id: string | null | undefined) => PatenteDef | null;
  findWeapon: (id: string | null | undefined) => WeaponDef | null;
  findRitual: (id: string | null | undefined) => RitualDef | null;
  findUpgrade: (id: string | null | undefined) => UpgradeDef | null;
  findCondition: (id: string | null | undefined) => ConditionDef | null;
  trailsForClass: (classId: string | null | undefined) => TrailDef[];
}
export type HomebrewKind =
  "weapon" | "item" | "power" | "ritual" | "condition" | "upgrade" | "origin" | "class" | "trail";

export interface HomebrewDraft {
  kind: HomebrewKind;
  name: string;
  draft?: boolean;
  data: Record<string, unknown>;
}
