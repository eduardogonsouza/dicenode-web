import { describe, expect, it, vi } from "vitest";
import { activeScene } from "@/features/tabletop/model/document";
import { moveToken } from "@/features/tabletop/model/operations";
import { normalizeTabletopDocument } from "@/features/tabletop/model/schema";
import { createEditorStore } from "./store";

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

  it("drops the redo branch after a new edit", () => {
    const store = createEditorStore(sampleDocument(), () => undefined);
    store.execute(moveToken(store.getSnapshot().document, "a", "t1", { x: 300, y: 100 }));
    store.undo();
    store.execute(moveToken(store.getSnapshot().document, "a", "t1", { x: 500, y: 100 }));
    expect(store.getSnapshot().canRedo).toBe(false);
  });

  it("switches to the scene an undo changes", () => {
    const store = createEditorStore(sampleDocument(), () => undefined);
    store.execute(moveToken(store.getSnapshot().document, "a", "t1", { x: 300, y: 100 }));
    store.navigate((document) => ({ ...document, activeSceneId: "b" }));

    store.undo();
    expect(activeScene(store.getSnapshot().document).id).toBe("a");
  });

  it("keeps navigation out of the history but still reports it", () => {
    const onChange = vi.fn();
    const store = createEditorStore(sampleDocument(), onChange);
    store.navigate((document) => ({ ...document, activeSceneId: "b" }));
    expect(store.getSnapshot().canUndo).toBe(false);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it("ignores an edit that changes nothing", () => {
    const onChange = vi.fn();
    const store = createEditorStore(sampleDocument(), onChange);
    store.execute(moveToken(store.getSnapshot().document, "a", "t1", { x: 100, y: 100 }));
    expect(onChange).not.toHaveBeenCalled();
    expect(store.getSnapshot().canUndo).toBe(false);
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
