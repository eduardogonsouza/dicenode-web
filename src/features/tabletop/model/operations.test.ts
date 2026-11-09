import { describe, expect, it } from "vitest";
import { applyDocumentCommand } from "./commands";
import { activeScene } from "./document";
import { snapTokenCenter, uniqueName } from "./geometry";
import {
  addScene,
  clearDoors,
  coverFog,
  doorFogStrokeId,
  placeToken,
  removeTemplate,
  toggleDoor,
} from "./operations";
import { normalizeTabletopDocument } from "./schema";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

function sampleDocument(): TabletopDocument {
  return normalizeTabletopDocument({
    scenes: [
      {
        id: "a",
        tokens: [{ id: "t1", name: "Token 1" }],
        doors: [
          {
            id: "porta",
            points: [
              { x: 200, y: 100 },
              { x: 200, y: 160 },
            ],
          },
        ],
        fog: {
          baseHidden: true,
          strokes: [{ id: "f1", mode: "reveal", points: [{ x: 10, y: 10 }] }],
        },
      },
    ],
  });
}

function apply(document: TabletopDocument, command: ReversibleDocumentCommand | null) {
  expect(command).not.toBeNull();
  return command ? applyDocumentCommand(document, command) : document;
}

describe("tabletop operations", () => {
  it("names a placed token after the ones already on the scene", () => {
    const document = sampleDocument();
    const next = apply(document, placeToken(document, "a", { x: 75, y: 75 }, "#e9e3cf", "t2"));
    const placed = activeScene(next).tokens.find((token) => token.id === "t2");
    expect(placed).toMatchObject({ name: "Token 2", x: 75, y: 75, size: 50 });
  });

  it("opens a door by revealing the fog around it, and closes it again", () => {
    const document = sampleDocument();
    const opened = apply(document, toggleDoor(document, "a", "porta"));
    const scene = activeScene(opened);
    expect(scene.doors[0]?.open).toBe(true);
    expect(scene.fog.strokes.map((stroke) => stroke.id)).toEqual(["f1", doorFogStrokeId("porta")]);

    const closed = apply(opened, toggleDoor(opened, "a", "porta"));
    expect(activeScene(closed).fog.strokes.map((stroke) => stroke.id)).toEqual(["f1"]);
  });

  it("keeps open doors revealed when the whole map is covered", () => {
    const document = sampleDocument();
    const opened = apply(document, toggleDoor(document, "a", "porta"));
    const covered = activeScene(apply(opened, coverFog(opened, "a", true))).fog;
    expect(covered.baseHidden).toBe(true);
    expect(covered.strokes.map((stroke) => stroke.id)).toEqual([doorFogStrokeId("porta")]);
  });

  it("removes the doors together with what they revealed", () => {
    const document = sampleDocument();
    const opened = apply(document, toggleDoor(document, "a", "porta"));
    const scene = activeScene(apply(opened, clearDoors(opened, "a")));
    expect(scene.doors).toEqual([]);
    expect(scene.fog.strokes.map((stroke) => stroke.id)).toEqual(["f1"]);
  });

  it("records nothing when there is nothing to remove", () => {
    expect(removeTemplate(sampleDocument(), "a", "missing")).toBeNull();
  });

  it("adds a scene and makes it the active one, undoably", () => {
    const document = sampleDocument();
    const { command, sceneId } = addScene(document);
    const next = apply(document, command);
    expect(next.activeSceneId).toBe(sceneId);
    expect(next.scenes.map((scene) => scene.name)).toContain("Cena 2");

    const undone = command ? applyDocumentCommand(next, command, "backward") : next;
    expect(undone.scenes.map((scene) => scene.id)).toEqual(["a"]);
    expect(undone.activeSceneId).toBe("a");
  });
});

describe("tabletop geometry", () => {
  it("centres odd-sized tokens in a cell and even-sized ones on a corner", () => {
    expect(snapTokenCenter({ x: 61, y: 140 }, 50, 50)).toEqual({ x: 75, y: 125 });
    expect(snapTokenCenter({ x: 61, y: 140 }, 100, 50)).toEqual({ x: 50, y: 150 });
  });

  it("numbers repeated names", () => {
    expect(uniqueName("Token 1", [])).toBe("Token 1");
    expect(uniqueName("Token 1", ["Token 1", "Token 2"])).toBe("Token 3");
    expect(uniqueName("Goblin", ["Goblin"])).toBe("Goblin 2");
  });
});
