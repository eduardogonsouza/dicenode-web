import { describe, expect, it, vi } from "vitest";
import { moveToken } from "@/utils/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/utils/tabletop/model/schema";
import { createEditorStore } from "@/utils/tabletop/editor/store";

function sampleDocument() {
  return normalizeTabletopDocument({
    scenes: [
      { id: "a", tokens: [{ id: "t1", x: 100, y: 100 }] },
      { id: "b", name: "Floresta" },
    ],
    activeSceneId: "a",
  });
}

function tokenX(store: ReturnType<typeof createEditorStore>) {
  return store.getSnapshot().document.scenes[0]?.tokens[0]?.x;
}

describe("editor store", () => {
  it("undoes and redoes a move", () => {
    const store = createEditorStore(sampleDocument(), () => undefined);
    store.execute(moveToken(store.getSnapshot().document, "a", "t1", { x: 300, y: 100 }));
    expect(tokenX(store)).toBe(300);
    expect(store.getSnapshot().canUndo).toBe(true);

    store.undo();
    expect(tokenX(store)).toBe(100);
    expect(store.getSnapshot().canRedo).toBe(true);

    store.redo();
    expect(tokenX(store)).toBe(300);
  });
});

describe("replacing the table", () => {
  it("swaps the whole document and forgets the history", () => {
    const onChange = vi.fn();
    const store = createEditorStore(sampleDocument(), onChange);
    store.execute(moveToken(store.getSnapshot().document, "a", "t1", { x: 300, y: 100 }));

    const fresh = normalizeTabletopDocument({ title: "Outra", scenes: [{ id: "z" }] });
    store.replace(fresh);

    expect(store.getSnapshot()).toMatchObject({ document: fresh, canUndo: false, canRedo: false });
    expect(onChange.mock.lastCall?.[2]?.kind).toBe("structural");
  });
});
