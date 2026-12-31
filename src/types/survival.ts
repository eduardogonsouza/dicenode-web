import type { BlockSheet } from "@/types/blockSheet";
import type {
  BAR_LABELS,
  SURVIVAL_ATTRIBUTES,
  SURVIVAL_SKILLS,
} from "@/utils/systems/survival/texts";

export type SurvivalAttribute = keyof typeof SURVIVAL_ATTRIBUTES;
export type SurvivalSkill = keyof typeof SURVIVAL_SKILLS;
export type SurvivalLabel = SurvivalAttribute | SurvivalSkill | keyof typeof BAR_LABELS;

export interface Bond {
  id: string;
  name: string;
  text: string;
  used: boolean;
}

export interface Supply {
  id: string;
  name: string;
  level: number;
}

export interface SurvivalWeapon {
  id: string;
  name: string;
  skill: SurvivalSkill;
  bonus: number;
  damage: number;
}

export interface SurvivalSheet extends BlockSheet {
  archetype: string;
  attributes: Record<SurvivalAttribute, number>;
  skills: Record<SurvivalSkill, number>;
  bonds: Bond[];
  supplies: Supply[];
  weapons: SurvivalWeapon[];
  labels: Partial<Record<SurvivalLabel, string>>;
}

export interface Outburst {
  name: string;
  text: string;
}
