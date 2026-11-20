import { readNumber } from "@/utils/archive/entries";
import { MAX_TOKEN_HP } from "./limits";
import type { Creature } from "@/types/archive";
import type { TokenEntity } from "@/types/tabletop";

type CreatureSource = Pick<Creature, "id" | "data">;

function startingHp(data: CreatureSource["data"]): TokenEntity["hp"] {
  const value = readNumber(data, "pv");
  if (value === null || value <= 0) {
    return undefined;
  }
  const max = Math.min(Math.round(value), MAX_TOKEN_HP);
  return { current: max, max };
}

export function tokenInitFromCreature(creature: CreatureSource): Partial<TokenEntity> {
  return { creatureId: creature.id, hp: startingHp(creature.data) };
}
