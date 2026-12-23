import { useRef } from "react";
import { toast } from "sonner";
import type { EntityRef, Point, TabletopScene } from "@/types/tabletop";
import { createId } from "@/utils/id";
import { pasteEntities, type CopiedEntity } from "@/utils/tabletop/model/entities";
import type { EditDocument } from "./useDocumentEdit";

interface SceneClipboardOptions {
  scene: TabletopScene;
  edit: EditDocument;
  onPasted: (pasted: EntityRef[]) => void;
}

export function useSceneClipboard({ scene, edit, onPasted }: SceneClipboardOptions) {
  const clipboard = useRef<CopiedEntity[]>([]);
  const pointer = useRef<Point | null>(null);

  const copy = (chosen: CopiedEntity[]) => {
    if (chosen.length > 0) {
      clipboard.current = chosen;
      toast(chosen.length === 1 ? "Copiado." : `${chosen.length} itens copiados.`);
    }
  };

  const paste = () => {
    const copied = clipboard.current;
    const first = copied[0];
    if (!first) {
      return;
    }
    const at = pointer.current ?? {
      x: first.entity.x + scene.grid.size,
      y: first.entity.y + scene.grid.size,
    };
    const refs = copied.map(({ kind }) => ({ kind, id: createId(kind) }));
    edit(
      (current) =>
        pasteEntities(
          current,
          scene.id,
          copied,
          at,
          refs.map((ref) => ref.id),
        ),
      copied.length === 1 ? "Colado." : `${copied.length} itens colados.`,
    );
    onPasted(refs);
  };

  const trackPointer = (point: Point | null) => {
    pointer.current = point;
  };

  return { copy, paste, trackPointer };
}
