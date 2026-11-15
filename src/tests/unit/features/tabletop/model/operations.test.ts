import { describe, expect, it } from "vitest";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { activeScene } from "@/utils/tabletop/model/document";
import { coverFog, doorFogStrokeId, toggleDoor } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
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
});
