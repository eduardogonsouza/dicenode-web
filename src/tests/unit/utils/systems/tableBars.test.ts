import { describe, expect, it } from "vitest";
import type { TokenPatchMessage } from "@/types/live";
import { playerTokenPatch } from "@/utils/live/projection";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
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

describe("barras livres na mesa", () => {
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
});
