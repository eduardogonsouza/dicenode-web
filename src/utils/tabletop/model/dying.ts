import { sameText } from "@/utils/search";
import { MAX_TOKEN_CONDITIONS } from "./limits";
import type { TokenEntity } from "@/types/tabletop";

export const DYING = "Morrendo";

export function isDown(token: Pick<TokenEntity, "hp">): boolean {
  return token.hp !== undefined && token.hp.max > 0 && token.hp.current <= 0;
}

export function withDying(token: TokenEntity, patch: Partial<TokenEntity>): Partial<TokenEntity> {
  const next = patch.hp?.current;
  if (token.characterId || next === undefined || next > 0 || isDown(token)) {
    return patch;
  }
  const conditions = patch.conditions ?? token.conditions ?? [];
  const known = conditions.some((condition) => sameText(condition, DYING));
  return known || conditions.length >= MAX_TOKEN_CONDITIONS
    ? patch
    : { ...patch, conditions: [...conditions, DYING] };
}
