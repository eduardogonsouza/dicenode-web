import { toast } from "sonner";
import type { EntityRef, TabletopScene } from "@/types/tabletop";
import { plural } from "@/utils/format";
import { lockedAmong, removeEntities } from "@/utils/tabletop/model/entities";
import type { EditDocument } from "./useDocumentEdit";

export function removeFromScene(
  edit: EditDocument,
  scene: TabletopScene,
  refs: readonly EntityRef[],
): EntityRef[] {
  const locked = lockedAmong(scene, refs);
  const removed = refs.length - locked.length;
  if (removed === 0) {
    toast(
      locked.length === 1
        ? "Este item está travado. Destrave para apagar."
        : "Estes itens estão travados. Destrave para apagar.",
    );
    return locked;
  }
  const notice = removed === 1 ? "Apagado da cena." : `${removed} itens apagados.`;
  const kept =
    locked.length > 0
      ? ` ${plural(locked.length, "travado ficou", "travados ficaram")} na cena.`
      : "";
  edit((document) => removeEntities(document, scene.id, refs), `${notice}${kept}`);
  return locked;
}
