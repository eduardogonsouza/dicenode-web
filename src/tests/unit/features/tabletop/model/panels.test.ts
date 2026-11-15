import { describe, expect, it } from "vitest";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { activeScene, findScene } from "@/utils/tabletop/model/document";
import { moveEntities } from "@/utils/tabletop/model/entities";
import { addCombatants, sortByScore } from "@/utils/tabletop/model/initiative";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { deleteScene } from "@/utils/tabletop/model/scenes";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

function sampleDocument(): TabletopDocument {
  return normalizeTabletopDocument({
    scenes: [
      {
        id: "a",
        name: "Mansão",
        tokens: [
          { id: "t1", name: "Agatha", x: 100, y: 100, hp: { current: 20, max: 30 } },
          { id: "t2", name: "Zumbi", x: 300, y: 100, hp: { current: 5, max: 40 } },
        ],
        objects: [{ id: "o1", libraryId: "baú", x: 200, y: 200 }],
      },
      { id: "b", name: "Porão" },
    ],
    objectLibrary: [{ id: "baú", name: "Baú" }],
    playerSceneId: "a",
  });
}

function apply(document: TabletopDocument, command: ReversibleDocumentCommand | null) {
  expect(command).not.toBeNull();
  return command ? applyDocumentCommand(document, command) : document;
}

function undo(document: TabletopDocument, command: ReversibleDocumentCommand | null) {
  return command ? applyDocumentCommand(document, command, "backward") : document;
}

describe("entities on the board", () => {
  it("moves tokens and objects together as one undo step", () => {
    const document = sampleDocument();
    const command = moveEntities(document, "a", [
      { kind: "token", id: "t1", x: 150, y: 100 },
      { kind: "object", id: "o1", x: 250, y: 200 },
    ]);
    const moved = activeScene(apply(document, command));
    expect(moved.tokens[0]?.x).toBe(150);
    expect(moved.objects[0]?.x).toBe(250);
    expect(activeScene(undo(apply(document, command), command)).tokens[0]?.x).toBe(100);
  });
});

describe("scenes", () => {
  it("deleting the live scene moves the players to a neighbour, and undo brings it back", () => {
    const document = sampleDocument();
    const command = deleteScene(document, "a");
    const next = apply(document, command);
    expect(next.scenes.map((scene) => scene.id)).toEqual(["b"]);
    expect(next.playerSceneId).toBe("b");
    const restored = undo(next, command);
    expect(restored.playerSceneId).toBe("a");
    expect(findScene(restored, "a")?.tokens).toHaveLength(2);
  });
});

describe("initiative", () => {
  it("adds each token once and keeps the turn through sorting", () => {
    const start = addCombatants(sampleDocument().initiative, [
      { name: "Agatha", tokenId: "t1", score: 12 },
      { name: "Zumbi", tokenId: "t2", score: 18 },
      { name: "Agatha", tokenId: "t1", score: 3 },
    ]);
    expect(start.combatants.map((entry) => entry.name)).toEqual(["Agatha", "Zumbi"]);
    const sorted = sortByScore(start);
    expect(sorted.combatants.map((entry) => entry.name)).toEqual(["Zumbi", "Agatha"]);
    expect(sorted.combatants[sorted.currentTurnIndex]?.name).toBe("Agatha");
  });
});
