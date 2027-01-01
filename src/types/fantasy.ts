import type { BlockSheet } from "@/types/blockSheet";
import type { ABILITIES, DAMAGE_TYPES, FANTASY_SKILLS } from "@/utils/systems/fantasy/labels";

export type Ability = keyof typeof ABILITIES;
export type FantasySkill = keyof typeof FANTASY_SKILLS;
export type Training = 0 | 1 | 2;
export type Stance = "normal" | "advantage" | "disadvantage";
export type D20Roll = "attack" | "check" | "save";
export type HitDie = 6 | 8 | 10 | 12;
export type FantasyDamage = (typeof DAMAGE_TYPES)[number];

export interface FantasyDefenses {
  resistant: FantasyDamage[];
  immune: FantasyDamage[];
  vulnerable: FantasyDamage[];
}

export interface FantasyAttack {
  id: string;
  name: string;
  bonus: number;
  damage: string;
  damageType: string;
}

export interface Slot {
  max: number;
  spent: number;
}

export interface SpellRoll {
  name: string;
  dice: string;
  higher: string;
  ability: boolean;
}

export interface FantasySpell {
  id: string;
  name: string;
  level: number;
  prepared: boolean;
  text: string;
  rolls: SpellRoll[];
}

export interface FeatureUses extends Slot {
  reset: "short" | "long";
}

export interface FantasyFeature {
  id: string;
  name: string;
  text: string;
  uses: FeatureUses | null;
}

export interface FantasyItem {
  id: string;
  name: string;
  quantity: number;
  text: string;
}

export interface FantasySheet extends BlockSheet {
  klass: string;
  species: string;
  background: string;
  level: number;
  abilities: Record<Ability, number>;
  saves: Record<Ability, boolean>;
  skills: Record<FantasySkill, Training>;
  armorClass: number;
  speed: string;
  initiativeBonus: number;
  hitDice: { size: HitDie; spent: number };
  deathSaves: { passed: number; failed: number };
  inspiration: boolean;
  attacks: FantasyAttack[];
  spellAbility: Ability | null;
  slotReset: "short" | "long";
  slots: Slot[];
  spells: FantasySpell[];
  features: FantasyFeature[];
  items: FantasyItem[];
  defenses: FantasyDefenses;
  coins: { pc: number; pp: number; pe: number; po: number; pl: number };
}
