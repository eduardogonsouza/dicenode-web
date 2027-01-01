import { describe, expect, it } from "vitest";
import { applyDocumentCommand, createPatchTokenCommand } from "@/utils/tabletop/model/commands";
import { activeScene } from "@/utils/tabletop/model/document";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import type { TabletopDocument } from "@/types/tabletop";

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
        templates: [
          {
            id: "area-1",
            shape: "cone",
            points: [
              { x: 400, y: 300 },
              { x: 500, y: 300 },
            ],
            label: "Fogo",
          },
        ],
      },
      { id: "b", name: "Floresta" },
    ],
    activeSceneId: "a",
  });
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
});
