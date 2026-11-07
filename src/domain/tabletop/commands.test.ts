import { describe, expect, it } from "vitest";
import {
  applyDocumentCommand,
  changeSetForCommand,
  createAppendFogStrokeCommand,
  createPatchSceneCommand,
  createPatchTokenCommand,
  createStructuralCommand,
  trimDocumentCommandHistory,
  type ReversibleDocumentCommand,
} from "./commands";
import { activeScene, createBlankScene } from "./document";
import { normalizeTabletopDocument } from "./normalize";
import type { FogStroke, TabletopDocument } from "./types";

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

function must(command: ReversibleDocumentCommand | null): ReversibleDocumentCommand {
  if (!command) {
    throw new Error("o comando deveria existir");
  }
  return command;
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
    const command = must(createPatchTokenCommand(before, "a", "t1", { x: 300, name: "Zumbi" }));
    expect(command).toMatchObject({ before: { x: 100 }, after: { x: 300 } });

    const after = applyDocumentCommand(before, command);
    expect(activeScene(after).tokens[0]?.x).toBe(300);
    expect(after.scenes[1]).toBe(before.scenes[1]);
    expect(applyDocumentCommand(after, command, "backward")).toEqual(before);
  });

  it("returns no command when nothing would change", () => {
    const document = sampleDocument();
    expect(createPatchTokenCommand(document, "a", "t1", { x: 100 })).toBeNull();
    expect(createPatchTokenCommand(document, "a", "fantasma", { x: 1 })).toBeNull();
    expect(createPatchSceneCommand(document, "a", { name: "Cripta" })).toBeNull();
  });

  it("opens a door and reveals its fog in a single undoable step", () => {
    const before = sampleDocument();
    const scene = activeScene(before);
    const reveal: FogStroke = {
      id: "door-fog-porta",
      mode: "reveal",
      shape: "rectangle",
      size: 1,
      points: [
        { x: 176, y: 76 },
        { x: 224, y: 184 },
      ],
    };
    const command = must(
      createPatchSceneCommand(before, "a", {
        doors: scene.doors.map((door) => ({ ...door, open: true })),
        fog: { ...scene.fog, strokes: [...scene.fog.strokes, reveal] },
      }),
    );

    const after = applyDocumentCommand(before, command);
    expect(activeScene(after).doors[0]?.open).toBe(true);
    expect(activeScene(after).fog.strokes).toEqual([reveal]);
    expect(changeSetForCommand(before, after, command).changedSceneIds).toEqual(["a"]);
    expect(applyDocumentCommand(after, command, "backward")).toEqual(before);
  });

  it("appends a fog stroke once and removes it on undo", () => {
    const before = sampleDocument();
    const command = must(createAppendFogStrokeCommand(before, "a", fogStroke("f1", 3)));

    const after = applyDocumentCommand(before, command);
    expect(applyDocumentCommand(after, command)).toBe(after);
    expect(activeScene(after).fog.strokes.map((stroke) => stroke.id)).toEqual(["f1"]);
    expect(applyDocumentCommand(after, command, "backward")).toEqual(before);
    expect(createAppendFogStrokeCommand(after, "a", fogStroke("f1", 3))).toBeNull();
  });

  it("undoes adding a scene and renaming the table", () => {
    const before = sampleDocument();
    const added = createBlankScene("Porão");
    const after: TabletopDocument = {
      ...before,
      title: "Mesa nova",
      scenes: [...before.scenes, added],
    };
    const command = must(createStructuralCommand(before, after));

    expect(applyDocumentCommand(before, command)).toEqual(after);
    expect(applyDocumentCommand(after, command, "backward")).toEqual(before);
    expect(changeSetForCommand(after, before, command)).toEqual({
      changedSceneIds: [],
      removedSceneIds: [added.id],
      librariesChanged: false,
    });
  });

  it("restores the scene order when undoing a removal", () => {
    const before = sampleDocument();
    const second = before.scenes[1];
    if (!second) {
      throw new Error("a mesa de exemplo tem duas cenas");
    }
    const after: TabletopDocument = { ...before, scenes: [second], activeSceneId: second.id };
    const command = must(createStructuralCommand(before, after));

    const undone = applyDocumentCommand(after, command, "backward");
    expect(undone.scenes.map((scene) => scene.id)).toEqual(["a", "b"]);
    expect(undone.activeSceneId).toBe("a");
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
