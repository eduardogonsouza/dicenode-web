import { useCallback, useEffect } from "react";
import { toast } from "sonner";
import { toastUndo } from "@/components/Toaster";
import type { EditorStore } from "@/types/editor";
import type { ReversibleDocumentCommand, TabletopDocument } from "@/types/tabletop";

type DocumentEdit = (document: TabletopDocument) => ReversibleDocumentCommand | null;

export type EditDocument = (build: DocumentEdit, undoNotice?: string) => void;

export function useDocumentEdit(store: EditorStore): EditDocument {
  useEffect(() => store.onRefusal((notice) => toast(notice, { id: notice })), [store]);
  return useCallback(
    (build, undoNotice) => {
      const accepted = store.execute(build(store.getSnapshot().document));
      if (accepted && undoNotice) {
        toastUndo(undoNotice, store.undo);
      }
    },
    [store],
  );
}
