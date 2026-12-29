import { useSyncExternalStore } from "react";
import {
  applyDocumentCommand,
  createStructuralCommand,
  rebaseOnPlayerChange,
  trimDocumentCommandHistory,
} from "@/utils/tabletop/model/commands";
import { overflowNotice } from "@/utils/tabletop/model/overflow";
import { keepingSound } from "@/utils/tabletop/model/sounds";
import type {
  ChangeOrigin,
  DocumentChangeListener,
  EditorSnapshot,
  EditorStore,
} from "@/types/editor";
import type { PlayerCommand, ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

const MAX_HISTORY_ENTRIES = 200;
const MAX_HISTORY_COST = 400_000;

function focusCommandScene(
  document: TabletopDocument,
  command: ReversibleDocumentCommand,
): TabletopDocument {
  return command.kind === "structural" || command.sceneId === document.activeSceneId
    ? document
    : { ...document, activeSceneId: command.sceneId };
}

export function createEditorStore(initial: TabletopDocument, onChange: DocumentChangeListener) {
  let past: ReversibleDocumentCommand[] = [];
  let future: ReversibleDocumentCommand[] = [];
  let snapshot: EditorSnapshot = { document: initial, canUndo: false, canRedo: false };
  const listeners = new Set<() => void>();
  const refusalListeners = new Set<(notice: string) => void>();

  const publish = (
    document: TabletopDocument,
    command: ReversibleDocumentCommand | null,
    origin: ChangeOrigin = "local",
  ) => {
    const before = snapshot.document;
    if (origin === "local" && command)
      document = { ...document, updatedAt: new Date().toISOString() };
    snapshot = { document, canUndo: past.length > 0, canRedo: future.length > 0 };
    onChange(before, document, command, origin);
    listeners.forEach((listener) => listener());
  };

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onRefusal(listener: (notice: string) => void) {
      refusalListeners.add(listener);
      return () => {
        refusalListeners.delete(listener);
      };
    },
    execute(command: ReversibleDocumentCommand | null): boolean {
      if (!command) {
        return false;
      }
      const next = applyDocumentCommand(snapshot.document, command);
      const refusal = overflowNotice(snapshot.document, next);
      if (refusal) {
        refusalListeners.forEach((listener) => listener(refusal));
        return false;
      }
      past = trimDocumentCommandHistory([...past, command], MAX_HISTORY_ENTRIES, MAX_HISTORY_COST);
      future = [];
      publish(next, command);
      return true;
    },
    executeForPlayer(command: PlayerCommand | null) {
      if (!command) {
        return;
      }
      const next = applyDocumentCommand(snapshot.document, command);
      if (overflowNotice(snapshot.document, next)) {
        return;
      }
      past = past.map((entry) => rebaseOnPlayerChange(entry, command));
      future = future.map((entry) => rebaseOnPlayerChange(entry, command));
      publish(next, command);
    },
    replace(next: TabletopDocument, origin: ChangeOrigin = "local") {
      const command = createStructuralCommand(snapshot.document, next);
      past = [];
      future = [];
      publish(next, command, origin);
    },
    receive(next: TabletopDocument) {
      if (next !== snapshot.document) {
        publish(next, createStructuralCommand(snapshot.document, next), "peer");
      }
    },
    navigate(update: (document: TabletopDocument) => TabletopDocument) {
      const next = update(snapshot.document);
      if (next !== snapshot.document) {
        publish(next, null);
      }
    },
    undo() {
      const command = past.at(-1);
      if (!command) {
        return;
      }
      past = past.slice(0, -1);
      future = [...future, command];
      const reverted = keepingSound(
        snapshot.document,
        applyDocumentCommand(snapshot.document, command, "backward"),
      );
      publish(focusCommandScene(reverted, command), command);
    },
    redo() {
      const command = future.at(-1);
      if (!command) {
        return;
      }
      future = future.slice(0, -1);
      past = [...past, command];
      const reapplied = keepingSound(
        snapshot.document,
        applyDocumentCommand(snapshot.document, command, "forward"),
      );
      publish(focusCommandScene(reapplied, command), command);
    },
  };
}

export function useEditorSnapshot(store: EditorStore): EditorSnapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
