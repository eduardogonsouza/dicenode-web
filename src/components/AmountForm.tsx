import type { FormEvent } from "react";
import { inputClass } from "@/components/PaperControls";
import { toastUndo } from "@/components/Toaster";
import { applyDamage } from "@/utils/tabletop/model/entities";
import { sheetOf } from "@/utils/tabletop/model/linkedVitals";
import type { EditDocument } from "@/utils/tabletop/shell/panels/types";
import type { SheetLinks } from "@/types/editor";
import type { TokenEntity } from "@/types/tabletop";
import {
  PANEL_INK,
  PANEL_INK_SECONDARY,
  PANEL_INK_SIZE,
  PANEL_INLINE,
} from "@/components/panelClasses";

interface AmountFormProps {
  sceneId: string;
  tokens: readonly TokenEntity[];
  edit: EditDocument;
  links?: SheetLinks;
}

const TOUCH_HIT_AREA =
  "pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']";
const DAMAGE_CLASS = `${PANEL_INK} ${PANEL_INK_SIZE} ${TOUCH_HIT_AREA}`;
const HEAL_CLASS = `${PANEL_INK_SECONDARY} ${PANEL_INK_SIZE} ${TOUCH_HIT_AREA}`;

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

export function AmountForm({ sceneId, tokens, edit, links }: AmountFormProps) {
  const apply = (amount: number) => {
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
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const field = event.currentTarget.elements.namedItem("amount");
    const amount = field instanceof HTMLInputElement ? field.valueAsNumber : NaN;
    if (Number.isFinite(amount) && amount > 0) {
      apply(submitter?.getAttribute("value") === "heal" ? -amount : amount);
    }
  };
  return (
    <form className={PANEL_INLINE} onSubmit={submit}>
      <input
        name="amount"
        type="number"
        inputMode="numeric"
        aria-label="Quantos pontos de dano ou cura"
        className={inputClass}
        defaultValue={1}
        min={1}
      />
      <button type="submit" value="damage" className={DAMAGE_CLASS}>
        Dano
      </button>
      <button type="submit" value="heal" className={HEAL_CLASS}>
        Cura
      </button>
    </form>
  );
}
