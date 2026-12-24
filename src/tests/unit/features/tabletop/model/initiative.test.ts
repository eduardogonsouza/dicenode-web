import { describe, expect, it } from "vitest";
import type { Combatant, InitiativeState } from "@/types/tabletop";
import { moveCombatant } from "@/utils/tabletop/model/initiative";

const combatant = (id: string, score: number): Combatant => ({
  id,
  name: id,
  score,
  tokenId: undefined,
  conditions: undefined,
  color: undefined,
});
const [a, b, c] = [combatant("a", 18), combatant("b", 12), combatant("c", 5)];
const state: InitiativeState = { combatants: [a, b, c], currentTurnIndex: 1, round: 2 };

describe("moveCombatant", () => {
  it("mover não troca quem está na vez nem os valores", () => {
    const moved = moveCombatant(state, "c", 0);
    expect(moved.combatants.map(({ id }) => id)).toEqual(["c", "a", "b"]);
    expect(moved.combatants[moved.currentTurnIndex]?.id).toBe("b");
    expect(moved.round).toBe(2);
    expect(moved.combatants.map(({ score }) => score)).toEqual([c.score, a.score, b.score]);
  });

  it("mover quem está na vez leva a vez junto", () => {
    expect(moveCombatant(state, "b", 2).currentTurnIndex).toBe(2);
  });

  it("mesma posição ou alguém que não existe devolve o mesmo estado", () => {
    expect(moveCombatant(state, "b", 1)).toBe(state);
    expect(moveCombatant(state, "z", 0)).toBe(state);
    expect(moveCombatant(state, "c", 99)).toBe(state);
  });

  it("posição fora da lista fica na ponta", () => {
    expect(moveCombatant(state, "a", 99).combatants.map(({ id }) => id)).toEqual(["b", "c", "a"]);
    expect(moveCombatant(state, "c", -3).combatants[0]?.id).toBe("c");
  });
});
