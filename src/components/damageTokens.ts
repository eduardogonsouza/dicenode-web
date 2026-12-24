import { toastUndo } from "@/components/Toaster";
import { applyDamage } from "@/utils/tabletop/model/entities";
import { sheetOf } from "@/utils/tabletop/model/linkedVitals";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { SheetLinks } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";

export interface DamageTarget {
  sceneId: string;
  tokens: readonly TokenEntity[];
  edit: EditDocument;
  links?: SheetLinks;
}

function damageSheets(tokens: readonly TokenEntity[], links: SheetLinks, amount: number) {
  const characterIds = tokens.flatMap((token) =>
    token.characterId && sheetOf(token, links.sheets) ? [token.characterId] : [],
  );
  if (characterIds.length === 0) {
    return;
  }
  const undo = links.vitals.damage(characterIds, amount);
  toastUndo(amount > 0 ? "Dano anotado na ficha." : "Cura anotada na ficha.", undo);
}

export function damageTokens({ sceneId, tokens, edit, links }: DamageTarget, amount: number) {
  edit((document) =>
    applyDamage(
      document,
      sceneId,
      tokens.map((token) => token.id),
      amount,
    ),
  );
  if (links) {
    damageSheets(tokens, links, amount);
  }
}
