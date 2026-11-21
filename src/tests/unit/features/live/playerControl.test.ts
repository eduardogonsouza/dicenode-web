import { describe, expect, it } from "vitest";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { playerTokenPatch } from "@/utils/live/projection";
import type { TokenPatchMessage } from "@/types/live";

const document = normalizeTabletopDocument({
  activeSceneId: "s1",
  playerSceneId: "s1",
  scenes: [
    {
      id: "s1",
      name: "Porão",
      tokens: [
        { id: "zumbi", name: "Zumbi", size: 80, ownerId: "ana", hp: { current: 30, max: 30 } },
        {
          id: "preso",
          name: "Preso",
          size: 80,
          ownerId: "ana",
          locked: true,
          hp: { current: 10, max: 10 },
        },
        {
          id: "agente",
          name: "Agente",
          ownerId: "ana",
          characterId: "ficha",
          hp: { current: 5, max: 5 },
        },
        { id: "cultista", name: "Cultista", hp: { current: 12, max: 12 } },
      ],
    },
  ],
});

function request(tokenId: string, change: Partial<TokenPatchMessage>): TokenPatchMessage {
  return { type: "token-patch", sceneId: "s1", tokenId, ...change };
}

function tokenAfter(
  tokenId: string,
  change: Partial<TokenPatchMessage>,
  from = "ana",
  allowed = true,
) {
  const command = playerTokenPatch(document, request(tokenId, change), from, allowed);
  const next = command ? applyDocumentCommand(document, command) : document;
  return { changed: command !== null, token: next.scenes[0]?.tokens.find((t) => t.id === tokenId) };
}

describe("a player playing a token they control", () => {
  it("changes the life and the size of a monster given to them", () => {
    expect(tokenAfter("zumbi", { pool: "hp", delta: -5 }).token?.hp?.current).toBe(25);
    expect(tokenAfter("zumbi", { sizeDelta: 40 }).token?.size).toBe(120);
  });

  it("keeps life within the pool and size within the limits", () => {
    expect(tokenAfter("zumbi", { pool: "hp", delta: 99 }).token?.hp?.current).toBe(30);
    expect(tokenAfter("zumbi", { pool: "hp", delta: -999 }).token?.hp?.current).toBe(-30);
    expect(tokenAfter("zumbi", { sizeDelta: -600 }).token?.size).toBe(12);
  });

  it("can heal a locked token but not resize it", () => {
    expect(tokenAfter("preso", { pool: "hp", delta: -1 }).token?.hp?.current).toBe(9);
    expect(tokenAfter("preso", { sizeDelta: 40 }).changed).toBe(false);
  });

  it("leaves life of a linked sheet to the sheet itself", () => {
    expect(tokenAfter("agente", { pool: "hp", delta: -1 }).changed).toBe(false);
  });

  it("refuses tokens of others, absent pools and a table locked by the master", () => {
    expect(tokenAfter("cultista", { pool: "hp", delta: -1 }).changed).toBe(false);
    expect(tokenAfter("zumbi", { pool: "hp", delta: -1 }, "bia").changed).toBe(false);
    expect(tokenAfter("zumbi", { pool: "pe", delta: -1 }).changed).toBe(false);
    expect(tokenAfter("zumbi", { pool: "hp", delta: -1 }, "ana", false).changed).toBe(false);
  });
});
