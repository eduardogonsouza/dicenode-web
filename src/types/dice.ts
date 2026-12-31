import type { z } from "zod";
import type { rollRecordSchema } from "@/utils/dice/schema";

export type DieType = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";

export type RollMode = "keep-highest" | "keep-lowest" | "sum" | "count-sixes" | "count-ones";

export interface DiceGroup {
  count: number;
  sides: number;
}

export interface RollResult {
  id: string;
  die: DieType;
  sides: number;
  count: number;
  modifier: number;
  extra?: DiceGroup[];
  rolls: number[];
  total: number;
  timestamp: string;
  label?: string;
  damageText?: string;
  mode?: RollMode;
  riskDice?: number;
  pushedFrom?: string;
  recorded?: boolean;
}

export interface RollRequest {
  sides: number;
  count?: number;
  modifier?: number;
  extra?: DiceGroup[];
  mode?: RollMode;
  label?: string;
  threat?: number;
  riskDice?: number;
  pushedFrom?: string;
}

export interface AttackPlan {
  title: string;
  multiplier: number;
  test: RollRequest;
  damage: RollRequest | null;
  critical: RollRequest | null;
  threat: number;
}

export interface AttackRoll {
  plan?: AttackPlan;
  test: RollResult;
  damage: RollResult | null;
  critical: boolean;
}

export interface DiceExpression extends DiceGroup {
  modifier: number;
  extra?: DiceGroup[];
}

export type RollRecord = z.output<typeof rollRecordSchema>;
