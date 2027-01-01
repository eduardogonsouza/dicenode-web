import { readNumber } from "@/utils/archive/entries";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";
import { isOrdem } from "@/utils/systems/systems";
import { MAX_TOKEN_HP } from "./limits";
import type { Creature } from "@/types/archive";
import type { TokenEntity } from "@/types/tabletop";

const LIFE_BAR = { id: "vida", name: "Vida" };

type CreatureSource = Pick<Creature, "id" | "data"> & { system?: string };

function startingHp(data: CreatureSource["data"]): TokenEntity["hp"] {
  const value = readNumber(data, "pv");
  if (value === null || value <= 0) {
    return undefined;
  }
  const max = Math.min(Math.round(value), MAX_TOKEN_HP);
  return { current: max, max };
}

function startingBars(data: CreatureSource["data"]): TokenEntity["bars"] {
  const { bars } = normalizeBlockSheet(data).data;
  return bars.length > 0 ? bars.map((bar) => ({ ...bar, current: bar.max })) : undefined;
}

export function tokenInitFromCreature(creature: CreatureSource): Partial<TokenEntity> {
  if (creature.system && !isOrdem(creature.system)) {
    return { creatureId: creature.id, hp: undefined, bars: startingBars(creature.data) };
  }
  return { creatureId: creature.id, hp: startingHp(creature.data) };
}

export function startingLife(
  system: string,
  hp: number,
  name: string = LIFE_BAR.name,
): Partial<TokenEntity> {
  return isOrdem(system)
    ? { hp: { current: hp, max: hp } }
    : { bars: [{ id: LIFE_BAR.id, name, current: hp, max: hp }] };
}

export function startingCreature(
  system: string,
  hp: number,
  name: string = LIFE_BAR.name,
): Record<string, unknown> {
  return isOrdem(system) ? { pv: hp } : { bars: [{ ...LIFE_BAR, name, max: hp }] };
}
