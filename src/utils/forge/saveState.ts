import type { SaveEvent, SaveState } from "@/types/forge";

export const initialSaveState: SaveState = {
  status: "new",
  documentId: null,
  revision: null,
  editedWhileSaving: false,
};

export function saveReducer(state: SaveState, event: SaveEvent): SaveState {
  switch (event.type) {
    case "import":
      return { ...initialSaveState, status: "dirty" };
    case "edit":
      if (state.status === "saving") return { ...state, editedWhileSaving: true };
      if (state.status === "error" || state.status === "conflict" || state.status === "dirty")
        return state;
      return { ...state, status: "dirty" };
    case "start":
      return { ...state, status: "saving", editedWhileSaving: false };
    case "success":
      return {
        status: state.editedWhileSaving ? "dirty" : "saved",
        documentId: event.documentId,
        revision: event.revision,
        editedWhileSaving: false,
      };
    case "failure":
      return { ...state, status: event.conflict ? "conflict" : "error", editedWhileSaving: false };
    case "loaded":
      return {
        status: "saved",
        documentId: event.documentId,
        revision: event.revision,
        editedWhileSaving: false,
      };
  }
}

export function hasUnsavedChanges(state: SaveState): boolean {
  return (
    state.status === "dirty" ||
    state.status === "error" ||
    state.status === "conflict" ||
    state.editedWhileSaving
  );
}
