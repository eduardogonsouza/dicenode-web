import { describe, expect, it } from "vitest";
import { playerView } from "@/utils/live/projection";
import { applyDocumentCommand } from "@/utils/tabletop/model/commands";
import { groupScenes, setSceneFolder } from "@/utils/tabletop/model/scenes";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";

const table = () =>
  normalizeTabletopDocument({
    version: 3,
    scenes: [
      { id: "a", name: "Recepção", folder: "  Hospital " },
      { id: "b", name: "Estrada" },
      { id: "c", name: "Ala B", folder: "Hospital" },
    ],
  });

describe("pastas de cenas", () => {
  it("junta as cenas da pasta na posição da primeira", () => {
    const groups = groupScenes(table().scenes);
    expect(groups.map((group) => [group.folder, group.scenes.map((scene) => scene.id)])).toEqual([
      ["Hospital", ["a", "c"]],
      [undefined, ["b"]],
    ]);
  });

  it("move de pasta e desfaz", () => {
    const before = table();
    const command = setSceneFolder(before, "b", "Fazenda");
    if (!command) {
      throw new Error("sem comando");
    }
    const after = applyDocumentCommand(before, command);
    expect(after.scenes[1]?.folder).toBe("Fazenda");
    expect(applyDocumentCommand(after, command, "backward").scenes[1]?.folder).toBeUndefined();
    expect(setSceneFolder(before, "a", "Hospital")).toBeNull();
  });

  it("não mostra o nome da pasta aos jogadores", () => {
    const [scene] = table().scenes;
    expect(scene && JSON.stringify(playerView(scene))).not.toContain("Hospital");
  });
});
