import type { TokenEntity } from "@/types/tabletop";

export function withoutCondition(token: TokenEntity, condition: string): Partial<TokenEntity> {
  const rounds = Object.entries(token.conditionRounds ?? {}).filter(([name]) => name !== condition);
  return {
    conditions: (token.conditions ?? []).filter((entry) => entry !== condition),
    conditionRounds: rounds.length > 0 ? Object.fromEntries(rounds) : undefined,
  };
}
