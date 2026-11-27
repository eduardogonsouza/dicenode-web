import { describe, expect, it } from "vitest";
import { initialSaveState, saveReducer } from "@/utils/forge/saveState";
import type { SaveState } from "@/types/forge";

const saved: SaveState = {
  status: "saved",
  documentId: "d1",
  revision: 3,
  editedWhileSaving: false,
};

describe("saveReducer", () => {
  it("edição depois de salvo fica não salvo", () => {
    expect(saveReducer(saved, { type: "edit" }).status).toBe("dirty");
  });

  it("começar a salvar fica salvando", () => {
    expect(saveReducer(saved, { type: "start" }).status).toBe("saving");
  });

  it("edição durante o salvamento não se perde", () => {
    const saving = saveReducer(saveReducer(saved, { type: "start" }), { type: "edit" });
    expect(saving.status).toBe("saving");
    const after = saveReducer(saving, { type: "success", documentId: "d1", revision: 4 });
    expect(after).toEqual({
      status: "dirty",
      documentId: "d1",
      revision: 4,
      editedWhileSaving: false,
    });
  });

  it("sucesso sem edição fica salvo", () => {
    const after = saveReducer(saveReducer(initialSaveState, { type: "start" }), {
      type: "success",
      documentId: "novo",
      revision: 1,
    });
    expect(after).toEqual({
      status: "saved",
      documentId: "novo",
      revision: 1,
      editedWhileSaving: false,
    });
  });

  it("falha separa erro de conflito", () => {
    const saving = saveReducer(saved, { type: "start" });
    expect(saveReducer(saving, { type: "failure", conflict: false }).status).toBe("error");
    expect(saveReducer(saving, { type: "failure", conflict: true }).status).toBe("conflict");
    expect(saveReducer(saving, { type: "failure", conflict: false }).revision).toBe(3);
  });

  it("começar um documento novo mantém o id nulo", () => {
    expect(saveReducer(initialSaveState, { type: "start" }).documentId).toBeNull();
  });

  it("carregar fica salvo com a revisão", () => {
    expect(
      saveReducer(initialSaveState, { type: "loaded", documentId: "d9", revision: 7 }),
    ).toEqual({
      status: "saved",
      documentId: "d9",
      revision: 7,
      editedWhileSaving: false,
    });
  });

  it("edição em erro ou conflito mantém o aviso", () => {
    expect(saveReducer({ ...saved, status: "conflict" }, { type: "edit" }).status).toBe("conflict");
    expect(saveReducer({ ...saved, status: "error" }, { type: "edit" }).status).toBe("error");
    expect(saveReducer(initialSaveState, { type: "edit" }).status).toBe("dirty");
  });
});
