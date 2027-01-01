import { describe, expect, it } from "vitest";
import type { TokenPatchMessage } from "@/types/live";
import { liveScene, playerTokenPatch } from "@/utils/live/projection";
import { newFantasySheet } from "@/utils/systems/fantasy/schema";
import { rollRequest } from "@/utils/systems/blockSheet";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { newQuickRoll, quickNpcOf, writeQuickNpc } from "@/utils/tabletop/model/quickNpc";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { SheetRoll } from "@/types/blockSheet";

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

describe("barras livres na mesa", () => {
  it("o jogador só muda a própria barra e não recebe defesas, e o NPC rápido nasce do jeito do sistema", () => {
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

    const data = {
      ...newFantasySheet(),
      defenses: { resistant: ["fogo" as const], immune: [], vulnerable: [] },
    };
    const sheet = { kind: "blocks", system: "fantasia-5e", name: "Dora", revision: 1 } as const;
    const shown = liveScene(
      tableWith({ characterId: "ch1" }).scenes[0]!,
      new Map([["ch1", { ...sheet, data, source: data }]]),
    );
    expect(shown.tokens[0]).toHaveProperty("bars");
    expect(JSON.stringify(shown)).not.toMatch(/defenses|resistant|fogo/);

    const npc = (system: string, roll: object, hp = 7, bar = "Casco") =>
      writeQuickNpc(system, {
        hp,
        bar,
        defense: null,
        rolls: [
          { ...newQuickRoll(quickNpcOf(system)), name: "Garra", ...roll },
          newQuickRoll(quickNpcOf(system)),
        ],
      }) as { rolls: SheetRoll[] };
    expect(npc("ordem-paranormal", { amount: 5, dice: "2d6+3" })).toEqual({
      pv: 7,
      attacks: [{ id: expect.any(String), name: "Garra", bonus: 5, damage: "2d6+3", notes: "" }],
    });
    const zombie = npc("sobrevivencia-zumbi", { name: "", amount: 4, flat: 2 }).rolls;
    expect(zombie).toHaveLength(1);
    expect(rollRequest(zombie[0]!)).toMatchObject({
      count: 4,
      sides: 6,
      mode: "count-sixes",
      label: "Ataque 1 · dano 2",
    });
    expect(npc("livre", { dice: "2d6+1" })).toMatchObject({
      bars: [{ name: "Casco", max: 7 }],
      rolls: [{ name: "Garra", dice: "2d6+1" }],
    });
  });
});
