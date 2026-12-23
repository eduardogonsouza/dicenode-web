import { useCallback } from "react";
import { toast } from "sonner";
import type { AccountLibrary, EditorStore, LibraryDrop } from "@/types/editor";
import type { EntityRef, ObjectLibraryItem, Point, TokenLibraryItem } from "@/types/tabletop";
import { createId } from "@/utils/id";
import { activeScene } from "@/utils/tabletop/model/document";
import {
  placeLibraryToken,
  placeLibraryTokens,
  placeObject,
} from "@/utils/tabletop/model/entities";
import { addLibraryItems } from "@/utils/tabletop/model/library";

interface LibraryPlacementOptions {
  store: EditorStore;
  account?: AccountLibrary;
  onPlaced: (placed: EntityRef[]) => void;
}

export function useLibraryPlacement({ store, account, onPlaced }: LibraryPlacementOptions) {
  const libraryItem = useCallback(
    async (drop: LibraryDrop): Promise<TokenLibraryItem | ObjectLibraryItem | null> => {
      const current = store.getSnapshot().document;
      const library = drop.kind === "token" ? current.tokenLibrary : current.objectLibrary;
      const found = library.find((entry) => entry.id === drop.id);
      if (!account || !drop.id.startsWith("account:") || (found && drop.kind !== "token")) {
        return found ?? null;
      }
      const copied = await account.materialize(drop.kind, drop.id);
      if (copied && !found) {
        const latest = store.getSnapshot().document;
        store.execute(
          drop.kind === "token"
            ? addLibraryItems(latest, [copied.item as TokenLibraryItem], [], copied.images)
            : addLibraryItems(latest, [], [copied.item as ObjectLibraryItem]),
        );
      }
      return copied?.item ?? found ?? null;
    },
    [store, account],
  );

  return useCallback(
    (drop: LibraryDrop, point: Point, count = 1, select = true) => {
      void libraryItem(drop)
        .then((item) => {
          if (!item) {
            return;
          }
          const current = store.getSnapshot().document;
          const target = activeScene(current);
          if (drop.kind === "token" && count > 1) {
            const token = item as TokenLibraryItem;
            const ids = Array.from({ length: count }, () => createId("token"));
            store.execute(
              placeLibraryTokens(current, target.id, token, point, ids, account?.tokenInit(token)),
            );
            if (select) onPlaced(ids.map((id) => ({ kind: "token", id })));
            return;
          }
          const id = createId(drop.kind);
          store.execute(
            drop.kind === "token"
              ? placeLibraryToken(
                  current,
                  target.id,
                  item as TokenLibraryItem,
                  point,
                  id,
                  account?.tokenInit(item as TokenLibraryItem),
                )
              : placeObject(current, target.id, item as ObjectLibraryItem, point, id),
          );
          if (select) onPlaced([{ kind: drop.kind, id }]);
        })
        .catch(() => toast("Não deu para trazer esse item da conta. Tente de novo."));
    },
    [store, libraryItem, account, onPlaced],
  );
}
