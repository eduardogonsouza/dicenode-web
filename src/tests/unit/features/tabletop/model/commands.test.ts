import { describe, expect, it } from "vitest";
import {
  applyDocumentCommand,
  createPatchTokenCommand,
  trimDocumentCommandHistory,
} from "@/utils/tabletop/model/commands";
import { activeScene } from "@/utils/tabletop/model/document";
import { moveDoorPoints, removeDoor, toggleDoor } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { FogStroke, ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

function sampleDocument(): TabletopDocument {
  return normalizeTabletopDocument({
    title: "Mesa",
    scenes: [
      {
        id: "a",
        name: "Cripta",
        tokens: [{ id: "t1", name: "Zumbi", x: 100, y: 100 }],
        doors: [
          {
            id: "porta",
            points: [
              { x: 200, y: 100 },
              { x: 200, y: 160 },
            ],
          },
        ],
      },
      { id: "b", name: "Floresta" },
    ],
    activeSceneId: "a",
  });
}

function fogStroke(id: string, points: number): FogStroke {
  return {
    id,
    mode: "hide",
    shape: "brush",
    size: 10,
    points: Array.from({ length: points }, () => ({ x: 0, y: 0 })),
  };
}

describe("document commands", () => {
  it("patches a token forward and back without touching other scenes", () => {
    const before = sampleDocument();
    const command = createPatchTokenCommand(before, "a", "t1", { x: 300, name: "Zumbi" })!;
    expect(command).toMatchObject({ before: { x: 100 }, after: { x: 300 } });

    const after = applyDocumentCommand(before, command);
    expect(activeScene(after).tokens[0]?.x).toBe(300);
    expect(after.scenes[1]).toBe(before.scenes[1]);
    expect(applyDocumentCommand(after, command, "backward")).toEqual(before);
  });

  it("keeps the newest commands that fit the history budget", () => {
    const append = (id: string, points: number): ReversibleDocumentCommand => ({
      kind: "append-fog-stroke",
      sceneId: "a",
      index: 0,
      stroke: fogStroke(id, points),
    });
    const strokeIds = (history: ReversibleDocumentCommand[]) =>
      history.map((command) => (command.kind === "append-fog-stroke" ? command.stroke.id : ""));
    const history = [append("antigo", 50), append("meio", 50), append("novo", 50)];

    expect(strokeIds(trimDocumentCommandHistory(history, 10, 120))).toEqual(["meio", "novo"]);
    expect(strokeIds(trimDocumentCommandHistory(history, 1, 1_000))).toEqual(["novo"]);
    expect(trimDocumentCommandHistory([append("enorme", 5_000)], 10, 10)).toHaveLength(1);
  });
});

describe("door editing", () => {
  const opened = () =>
    applyDocumentCommand(sampleDocument(), toggleDoor(sampleDocument(), "a", "porta")!);
  const doorFog = (document: TabletopDocument) =>
    activeScene(document).fog.strokes.filter((stroke) => stroke.id === "door-fog-porta");

  it("moves an open door and its opening in the fog together", () => {
    const before = opened();
    const points = [
      { x: 300, y: 100 },
      { x: 300, y: 200 },
    ] as const;
    const after = applyDocumentCommand(before, moveDoorPoints(before, "a", "porta", [...points])!);

    expect(activeScene(after).doors[0]?.points).toEqual(points);
    expect(doorFog(after)).toHaveLength(1);
    expect(doorFog(after)[0]?.points).not.toEqual(doorFog(before)[0]?.points);
  });

  it("removes a door together with its opening in the fog", () => {
    const before = opened();
    const command = removeDoor(before, "a", "porta")!;
    const after = applyDocumentCommand(before, command);

    expect(activeScene(after).doors).toHaveLength(0);
    expect(doorFog(after)).toHaveLength(0);
    expect(removeDoor(after, "a", "porta")).toBeNull();
  });
});
