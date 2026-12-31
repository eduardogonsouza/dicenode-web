import type { ArchiveVariant } from "@/utils/tabletop/model/tokenVariants";
import type { z } from "zod";
import type * as schema from "@/utils/characters/schema";
import type { CreatureAttack, ResourceMode } from "@/types/archive";
import type { AttributeKey, SkillSpec } from "@/types/ordem";

export type CreatedValues = Record<string, string>;

export interface ContentRef {
  id: string;
  label: string;
  description?: string;
  cost?: string;
  imageAssetId?: string;
}

type InventorySource =
  { kind: "catalog"; id: string } | { kind: "campaign"; id: string } | { kind: "free" };

export type ItemKind = "geral" | "arma" | "protecao" | "municao" | "amaldicoado";

export interface ItemUpgrade {
  id?: string | null;
  name: string;
  description: string;
}

export interface InventoryItem {
  uid: string;
  source: InventorySource;
  name: string;
  slots: number;
  quantity: number;
  category: string;
  notes: string;
  equipped: boolean;
  kind?: ItemKind;
  defense?: number;
  element?: string;
  upgrades?: ItemUpgrade[];
  imageAssetId?: string;
}

export interface RitualRef extends ContentRef {
  circle?: number;
  execution?: string;
  range?: string;
  area?: string;
  target?: string;
  duration?: string;
  resistance?: string;
  dice?: string;
  diceDiscente?: string;
  diceTrue?: string;
  symbol?: string;
}

export interface AttackBoost {
  name: string;
  threat: number;
  multiplier: number;
  bonus: number;
  damage: string;
  once?: boolean;
}

export interface SheetAttack extends CreatureAttack {
  critical?: number;
  multiplier?: number;
  damageType?: string;
  range?: string;
  skill?: string;
  damageAttribute?: AttributeKey;
  extraDamage?: string;
  imageAssetId?: string;
  boosts?: AttackBoost[];
}

interface CharacterDefenses {
  resistances: Array<{ type: string; value: number }>;
  bonus: number;
}

interface CharacterIdentity {
  player: string;
  appearance: string;
  personality: string;
  background: string;
  objective: string;
  notes: string;
}

interface CharacterSkill {
  trained: number;
  other: number;
}

export interface CharacterVitals {
  pv: number;
  pe: number;
  san: number;
  pd: number;
}

export interface CharacterData {
  v: number;
  identity: CharacterIdentity;
  attributes: Record<AttributeKey, number>;
  origin: ContentRef | null;
  klass: ContentRef | null;
  trail: ContentRef | null;
  progression: { nex: number };
  skills: Record<string, CharacterSkill>;
  skillAttributes: Partial<Record<string, AttributeKey>>;
  conditions: string[];
  proficiencies: string[];
  vitals: CharacterVitals;
  vitalBonus: CharacterVitals;
  tokenAssetId: string | null;
  tokenVariantAssetIds?: string[];
  tokenVariants?: ArchiveVariant[];
  tempVitals: CharacterVitals;
  resource: ResourceMode;
  powers: ContentRef[];
  rituals: RitualRef[];
  defenses: CharacterDefenses;
  inventory: { credit: number; prestige: number; rank: string | null; items: InventoryItem[] };
  attacks: SheetAttack[];
  unknownRefs: string[];
}

export interface WizardDraft {
  name: string;
  attributes: Record<AttributeKey, number>;
  originId: string | null;
  classId: string | null;
  choices: Record<string, string[]>;
  identity: CharacterIdentity;
  imageAssetId: string | null;
}

export interface ChoiceSlot {
  key: string;
  label: string;
  options: SkillSpec[];
  count: number;
}

export interface NormalizedCharacter {
  data: CharacterData;
  readOnly: boolean;
}

export type CharacterRecord = z.output<typeof schema.characterSchema>;

export interface CharacterDraft<T extends object = CharacterData> {
  name: string;
  campaignId: string | null;
  playerName: string | null;
  system: string;
  imageAssetId?: string | null;
  data: T;
  importedSheet?: object;
}

export interface CharacterPatch {
  name?: string;
  playerName?: string | null;
  campaignId?: string | null;
  imageAssetId?: string | null;
  notes?: string | null;
}

export type SaveState = "saved" | "saving" | "conflict" | "readonly" | "failed";
