import { describe, expect, it } from "vitest";
import { applyDocumentCommand } from "./commands";
import { activeScene, findScene } from "./document";
import { applyDamage, moveEntities, removeEntities, restack } from "./entities";
import {
  addCombatants,
  advanceTurn,
  endCombat,
  removeCombatant,
  sortByScore,
  updateInitiative,
} from "./initiative";
import { addLibraryItems, objectItemFrom, removeLibraryItem } from "./library";
import { addFogStroke } from "./operations";
import { normalizeTabletopDocument } from "./schema";
import { deleteScene, duplicateScene, moveScene } from "./scenes";
import { getTabletopStackEntries } from "./stack";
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

  it("records nothing when nothing moves", () => {
    const document = sampleDocument();
    expect(moveEntities(document, "a", [{ kind: "token", id: "t1", x: 100, y: 100 }])).toBeNull();
  });

  it("removes a mixed selection", () => {
    const document = sampleDocument();
    const scene = activeScene(
      apply(
        document,
        removeEntities(document, "a", [
          { kind: "token", id: "t2" },
          { kind: "object", id: "o1" },
        ]),
      ),
    );
    expect(scene.tokens.map((token) => token.id)).toEqual(["t1"]);
    expect(scene.objects).toEqual([]);
  });

  it("damages and heals within the pool", () => {
    const document = sampleDocument();
    const hurt = activeScene(apply(document, applyDamage(document, "a", ["t1", "t2"], 10)));
    expect(hurt.tokens.map((token) => token.hp?.current)).toEqual([10, -5]);
    const healed = activeScene(apply(document, applyDamage(document, "a", ["t1"], -50)));
    expect(healed.tokens[0]?.hp?.current).toBe(30);
  });

  it("raises an entity one step in the stack", () => {
    const document = sampleDocument();
    const order = (current: TabletopDocument) =>
      getTabletopStackEntries(activeScene(current)).map((entry) => entry.entity.id);
    expect(order(document)).toEqual(["o1", "t1", "t2"]);
    const raised = apply(document, restack(document, "a", { kind: "object", id: "o1" }, 1));
    expect(order(raised)).toEqual(["t1", "o1", "t2"]);
    expect(restack(raised, "a", { kind: "token", id: "t2" }, 1)).toBeNull();
  });
});

describe("scenes", () => {
  it("duplicates a scene right after it and opens the copy", () => {
    const document = sampleDocument();
    const next = apply(document, duplicateScene(document, "a"));
    expect(next.scenes.map((scene) => scene.name)).toEqual(["Mansão", "Mansão (cópia)", "Porão"]);
    expect(activeScene(next).tokens).toHaveLength(2);
    expect(next.activeSceneId).not.toBe("a");
  });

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

  it("never deletes the last scene", () => {
    const single = normalizeTabletopDocument({ scenes: [{ id: "only" }] });
    expect(deleteScene(single, "only")).toBeNull();
  });

  it("reorders scenes", () => {
    const document = sampleDocument();
    const next = apply(document, moveScene(document, "b", -1));
    expect(next.scenes.map((scene) => scene.id)).toEqual(["b", "a"]);
    expect(moveScene(next, "b", -1)).toBeNull();
  });
});

describe("library", () => {
  it("removing an object item also clears its instances", () => {
    const document = sampleDocument();
    const next = apply(document, removeLibraryItem(document, "object", "baú"));
    expect(next.objectLibrary).toEqual([]);
    expect(activeScene(next).objects).toEqual([]);
  });

  it("sizes an object from its picture", () => {
    const item = objectItemFrom({
      name: "Mesa",
      imageDataUrl: "data:image/png;base64,AAAA",
      width: 400,
      height: 200,
    });
    expect([item.defaultWidth, item.defaultHeight]).toEqual([200, 100]);
    const document = sampleDocument();
    expect(apply(document, addLibraryItems(document, [], [item])).objectLibrary).toHaveLength(2);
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

  it("wraps into the next round and back", () => {
    const state = addCombatants(sampleDocument().initiative, [{ name: "A" }, { name: "B" }]);
    const next = advanceTurn(advanceTurn(state, 1), 1);
    expect([next.round, next.currentTurnIndex]).toEqual([2, 0]);
    expect(advanceTurn(next, -1)).toMatchObject({ round: 1, currentTurnIndex: 1 });
    expect(advanceTurn(state, -1)).toBe(state);
  });

  it("keeps the current turn when someone before it leaves", () => {
    const state = advanceTurn(
      addCombatants(sampleDocument().initiative, [{ name: "A" }, { name: "B" }, { name: "C" }]),
      1,
    );
    const first = state.combatants[0];
    const after = first ? removeCombatant(state, first.id) : state;
    expect(after.combatants[after.currentTurnIndex]?.name).toBe("B");
  });

  it("is undoable", () => {
    const document = sampleDocument();
    const command = updateInitiative(document, (state) => addCombatants(state, [{ name: "A" }]));
    const next = apply(document, command);
    expect(next.initiative.combatants).toHaveLength(1);
    expect(undo(next, command).initiative.combatants).toHaveLength(0);
    expect(apply(next, updateInitiative(next, endCombat)).initiative.combatants).toEqual([]);
  });
});

describe("fog memory", () => {
  it("remembers revealed areas only when exploration is on", () => {
    const stroke = {
      id: "f1",
      mode: "reveal" as const,
      shape: "brush" as const,
      size: 50,
      points: [{ x: 10, y: 10 }],
    };
    const plain = sampleDocument();
    expect(activeScene(apply(plain, addFogStroke(plain, "a", stroke))).fog.explored).toEqual([]);

    const exploring = normalizeTabletopDocument({
      scenes: [{ id: "a", fog: { baseHidden: true, exploration: true } }],
    });
    const remembered = activeScene(apply(exploring, addFogStroke(exploring, "a", stroke))).fog;
    expect(remembered.explored.map((entry) => entry.id)).toEqual(["f1"]);
  });
});
