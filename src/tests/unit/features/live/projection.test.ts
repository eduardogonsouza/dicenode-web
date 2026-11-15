import { describe, expect, it } from "vitest";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { acceptMoveRequest, liveInitiative, liveScene } from "@/utils/live/projection";

const document = normalizeTabletopDocument({
  activeSceneId: "s1",
  playerSceneId: "s1",
  scenes: [
    {
      id: "s1",
      name: "Porão",
      tokens: [
        {
          id: "agatha",
          name: "Agatha",
          x: 100,
          y: 100,
          ownerId: "bia",
          hp: { current: 9, max: 9 },
        },
        { id: "zumbi", name: "Zumbi", x: 300, y: 300, visible: false, creatureId: "c1" },
        {
          id: "vulto",
          name: "Vulto",
          x: 500,
          y: 500,
          hpHiddenFromPlayers: true,
          hp: { current: 30, max: 30 },
          creatureId: "c2",
        },
        { id: "porta", name: "Porta", x: 700, y: 700, ownerId: "bia", locked: true },
      ],
    },
  ],
  initiative: {
    round: 2,
    currentTurnIndex: 1,
    combatants: [
      { id: "i1", name: "Agatha", tokenId: "agatha" },
      { id: "i2", name: "Zumbi", tokenId: "zumbi" },
      { id: "i3", name: "Vulto", tokenId: "vulto" },
    ],
  },
});
const scene = document.scenes[0]!;

describe("live projection", () => {
  it("never sends hidden tokens, sheets or hidden health", () => {
    const shown = liveScene(scene);
    expect(shown.tokens.map((token) => token.id)).toEqual(["agatha", "vulto", "porta"]);
    const vulto = shown.tokens.find((token) => token.id === "vulto")!;
    expect(vulto).not.toHaveProperty("hp");
    expect(vulto).not.toHaveProperty("creatureId");
    expect(shown.tokens.find((token) => token.id === "agatha")).toHaveProperty("hp");
  });

  it("drops hidden combatants and hides whose turn it is when it is theirs", () => {
    expect(liveInitiative(document, scene)).toEqual({
      round: 2,
      currentId: null,
      combatants: [
        { id: "i1", name: "Agatha", tokenId: "agatha", color: null },
        { id: "i3", name: "Vulto", tokenId: "vulto", color: null },
      ],
    });
  });

  it("moves a token only for its owner, when allowed and not locked", () => {
    const request = {
      type: "move-request" as const,
      sceneId: "s1",
      tokenId: "agatha",
      x: 400,
      y: 120,
      final: true,
    };
    const command = acceptMoveRequest(document, request, "bia", true);
    expect(command).not.toBeNull();
    const moved = applyDocumentCommand(document, command!);
    expect(moved.scenes[0]!.tokens[0]).toMatchObject({ x: 400, y: 120 });

    expect(acceptMoveRequest(document, request, "bia", false)).toBeNull();
    expect(acceptMoveRequest(document, request, "caio", true)).toBeNull();
    expect(acceptMoveRequest(document, request, null, true)).toBeNull();
    expect(acceptMoveRequest(document, { ...request, tokenId: "porta" }, "bia", true)).toBeNull();
    expect(acceptMoveRequest(document, { ...request, sceneId: "outra" }, "bia", true)).toBeNull();
  });
});
