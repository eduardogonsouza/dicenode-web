import { expect, it } from "vitest";
import type { RollRecord } from "@/types/dice";
import { groupPlays, repeatRequest } from "@/utils/dice/plays";

const record = (label: string, characterId = "helena"): RollRecord => ({
  id: `${characterId}-${label}-${Math.random()}`,
  characterId,
  characterName: characterId,
  campaignId: null,
  label,
  sides: label.startsWith("Dano") ? 6 : 20,
  modifier: 0,
  mode: label.startsWith("Dano") ? "sum" : "keep-highest",
  rolls: [4],
  total: 4,
  createdAt: "2026-12-23T10:00:00Z",
});

const shapeOf = (rolls: RollRecord[]) =>
  groupPlays(rolls).map(({ attack, damage, roll }) => [attack, damage, roll].map((one) => one?.id));

it("junta o dano ao ataque vizinho, um para um", () => {
  const test = record("Teste · Faca · Luta");
  const damage = record("Dano · Faca · 1d4+1");
  const critical = record("Dano crítico · Faca · 2d4+1 (dados ×2)");
  const boosted = record("Teste · Faca · Luta · momento +5");
  expect(shapeOf([critical, boosted, damage, test])).toEqual([
    [boosted.id, critical.id, undefined],
    [test.id, damage.id, undefined],
  ]);
  expect(shapeOf([damage, test, record("Teste · Faca · Luta")])).toHaveLength(2);
});

it("não junta o que não é da mesma jogada nem perde rolagem", () => {
  const rolls = [
    record("Teste · Faca · Luta"),
    record("Teste · Faca · Luta"),
    record("Dano · Faca · 1d4"),
    record("Dano · Faca · 1d4", "caio"),
    record("Teste · Faca · Luta"),
    record("Dano · Faca · 1d4"),
    record("Teste · Faca longa · Luta"),
    record("Percepção"),
  ];
  const plays = groupPlays(rolls);
  expect(plays).toHaveLength(rolls.length);
  expect(
    plays.flatMap(({ attack, damage, roll }) => [attack, damage, roll].filter(Boolean)),
  ).toEqual(rolls);
});

it("repete a rolagem sem o bônus do mestre, que vale uma vez", () => {
  const boosted = { ...record("Percepção · momento +5"), modifier: 7, rolls: [3, 9] };
  expect(repeatRequest(boosted)).toEqual({
    sides: 20,
    count: 2,
    modifier: 2,
    mode: "keep-highest",
    label: "Percepção",
  });
});
