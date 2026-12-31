import { describe, expect, it } from "vitest";
import type { LinkedSheets } from "@/types/editor";
import type { TokenPatchMessage } from "@/types/live";
import { liveScene, playerTokenPatch } from "@/utils/live/projection";
import {
  applyBarsDiff,
  barsUndo,
  barValues,
  firstBarDamage,
  normalizeBlockSheet,
} from "@/utils/systems/blockSheet";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { tokenInitFromCreature } from "@/utils/tabletop/model/creatureToken";
import { applyDamage } from "@/utils/tabletop/model/entities";
import { barsOf, linkSheet, poolOf } from "@/utils/tabletop/model/linkedVitals";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const bars = [
  { id: "vida", name: "Vida", current: 12, max: 20 },
  { id: "mana", name: "Mana", current: 9, max: 12 },
];

const tableWith = (token: Record<string, unknown>) =>
  normalizeTabletopDocument({
    activeSceneId: "s1",
    playerSceneId: "s1",
    scenes: [{ id: "s1", name: "Vila", tokens: [{ id: "t1", name: "Bruna", ...token }] }],
  });

const tokenOf = (document: ReturnType<typeof tableWith>) => document.scenes[0]!.tokens[0]!;

const sheet = normalizeBlockSheet({
  bars: [
    { id: "vida", name: "Vida", max: 20 },
    { id: "mana", name: "Mana", max: 12 },
  ],
  vitals: { vida: 12, mana: 9 },
  tempVitals: { vida: 3 },
  conditions: ["Com fome"],
}).data;

const linked: LinkedSheets = new Map([
  ["ch1", { kind: "blocks", name: "Bruna", data: sheet, revision: 1, system: "livre" }],
]);

describe("barras livres na mesa", () => {
  it("o token sem barras continua sem o campo", () => {
    expect(tokenOf(tableWith({ hp: { current: 3, max: 9 } }))).not.toHaveProperty("bars");
    expect(tokenOf(tableWith({ bars: "quebrado" })).bars).toBeUndefined();
  });

  it("as barras vêm da ficha ligada, e não do token", () => {
    const token = tokenOf(tableWith({ bars, characterId: "ch1" }));
    expect(barsOf(token, linked)).toEqual(bars);
    expect(barsOf({ ...token, characterId: "sumiu" }, linked)).toEqual([]);
    expect(poolOf(token, linked, "hp")).toEqual({ current: 12, max: 20 });
    expect(poolOf(token, linked, "pe")).toBeUndefined();
    expect(linkSheet("ch1")).toHaveProperty("bars", undefined);
  });

  it("a criatura Livre entrega as barras cheias ao token", () => {
    const data = { bars: [{ id: "vida", name: "Vida", max: 20 }], pv: 99 };
    expect(tokenInitFromCreature({ id: "c1", system: "livre", data })).toEqual({
      creatureId: "c1",
      hp: undefined,
      bars: [{ id: "vida", name: "Vida", current: 20, max: 20 }],
    });
  });

  it("com a vida escondida nenhuma barra sai da mesa", () => {
    const shown = (token: Record<string, unknown>) =>
      liveScene(tableWith(token).scenes[0]!, linked).tokens[0];
    expect(shown({ bars })).toMatchObject({ bars });
    expect(shown({ characterId: "ch1" })).toMatchObject({ bars, conditions: ["Com fome"] });
    expect(shown({ bars, hpHiddenFromPlayers: true })).not.toHaveProperty("bars");
    expect(shown({ characterId: "ch1", hpHiddenFromPlayers: true })).not.toHaveProperty("bars");
  });

  it("o jogador só muda barra que existe no token dele, dentro do máximo", () => {
    const ask = (change: Partial<TokenPatchMessage>, token: Record<string, unknown> = {}) => {
      const table = tableWith({ bars, ownerId: "bia", ...token });
      const request = { type: "token-patch", sceneId: "s1", tokenId: "t1", ...change } as const;
      const command = playerTokenPatch(table, request, "bia", true);
      return command && tokenOf(applyDocumentCommand(table, command)).bars;
    };
    expect(ask({ bar: "mana", delta: -2 })?.[1]).toMatchObject({ current: 7 });
    expect(ask({ bar: "mana", delta: 50 })?.[1]).toMatchObject({ current: 12 });
    expect(ask({ bar: "mana", delta: -50 })?.[1]).toMatchObject({ current: 0 });
    expect(ask({ bar: "outra", delta: -2 })).toBeNull();
    expect(ask({ bar: "mana", delta: -2 }, { characterId: "ch1" })).toBeNull();
    expect(ask({ bar: "mana", delta: -2 }, { hpHiddenFromPlayers: true })).toBeNull();
  });

  it("o dano desconta da primeira barra e não passa de zero", () => {
    const table = tableWith({ bars });
    const hit = applyDocumentCommand(table, applyDamage(table, "s1", ["t1"], 30)!);
    expect(tokenOf(hit).bars).toEqual([{ ...bars[0], current: 0 }, bars[1]]);
    expect(tokenOf(hit).conditions).toBeUndefined();
  });

  it("dano na ficha gasta o temporário e o desfazer volta ao começo", () => {
    const after = applyBarsDiff(sheet, firstBarDamage(sheet, 5));
    expect(after).toMatchObject({ vitals: { vida: 10, mana: 9 }, tempVitals: { vida: 0 } });
    expect(barValues(applyBarsDiff(after, barsUndo(sheet, after)))).toEqual(barValues(sheet));
    expect(firstBarDamage({ ...sheet, bars: [] }, 5)).toEqual({});
  });
});
