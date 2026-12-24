import { describe, expect, it } from "vitest";
import { dockEntries } from "@/utils/tabletop/shell/tableMode";
import type { DockPanelId } from "@/types/editor";

const ORDER: DockPanelId[] = [
  "library",
  "scene",
  "layers",
  "initiative",
  "dice",
  "clocks",
  "audio",
  "monitor",
  "forge",
];
const WITHOUT_FORGE = ORDER.filter((id) => id !== "forge");

describe("dockEntries", () => {
  it("Conduzir mostra os três painéis na ordem da pessoa", () => {
    expect(dockEntries("play", ORDER, [], ORDER).main).toEqual(["initiative", "dice", "clocks"]);
    expect(dockEntries("play", [...ORDER].reverse(), [], ORDER).main).toEqual([
      "clocks",
      "dice",
      "initiative",
    ]);
  });

  it("painel escondido passa para os outros", () => {
    const { main, others } = dockEntries("play", ORDER, ["dice"], ORDER);
    expect(main).toEqual(["initiative", "clocks"]);
    expect(others).toContain("dice");
  });

  it("todo painel disponível aparece uma vez só, e a Forja só com a mesa na conta", () => {
    for (const mode of ["prep", "play"] as const) {
      const { main, others } = dockEntries(mode, ORDER, ["scene"], WITHOUT_FORGE);
      expect([...main, ...others].sort()).toEqual([...WITHOUT_FORGE].sort());
    }
  });
});
