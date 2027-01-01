import { IconBackpack } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { named, written } from "@/components/BlockCards";
import { RollPills } from "@/components/BlockPieces";
import { readCount } from "@/components/CreateForm";
import { PanelError } from "@/components/PanelText";
import { SheetList } from "@/components/SheetList";
import type { FreeSheetSession } from "@/hooks/characters/useBlockSheet";
import type { RollRequest } from "@/types/dice";
import type { FreeSheet } from "@/types/freeSheet";
import { createId } from "@/utils/id";
import { readItemRolls, writeItemRolls } from "@/utils/systems/free/itemRolls";
import { MAX_ITEM_ROLLS, MAX_ITEMS, QUANTITY_RANGE } from "@/utils/systems/free/schema";

const FIELDS = [
  { name: "name", label: "Nome", required: true, placeholder: "Corda" },
  { name: "quantity", label: "Quantidade", initial: "1", count: QUANTITY_RANGE },
  { name: "text", label: "Descrição", long: "plain" },
  {
    name: "rolls",
    label: "Rolagens",
    long: "plain",
    placeholder: "Uma por linha, como Ataque: 1d20+5",
  },
] as const;

export function FreeItems({
  data,
  disabled,
  book,
  onChange,
  onRoll,
}: {
  data: FreeSheet;
  disabled: boolean;
  book: ReactNode;
  onChange: FreeSheetSession["setData"];
  onRoll: (request: RollRequest) => void;
}) {
  return (
    <SheetList
      label="Itens"
      noun="item"
      icon={IconBackpack}
      empty="Nenhum item ainda."
      entries={data.items}
      max={MAX_ITEMS}
      limit={`${MAX_ITEMS} itens`}
      quantityRange={QUANTITY_RANGE}
      fields={FIELDS}
      book={book}
      valuesOf={({ name, quantity, text, rolls }) => ({
        name,
        quantity: String(quantity),
        text,
        rolls: writeItemRolls(rolls),
      })}
      read={(typed, edited) => {
        const name = named(typed.name);
        const rolls = readItemRolls(typed.rolls ?? "", name);
        return (
          rolls && {
            id: edited?.id ?? createId("item"),
            name,
            quantity: readCount(typed.quantity, 1),
            text: written(typed.text),
            rolls,
          }
        );
      }}
      problem={
        <PanelError role="alert">
          {`Não entendi as rolagens. Escreva uma por linha, como Ataque: 1d20+5. Cabem até ${MAX_ITEM_ROLLS}.`}
        </PanelError>
      }
      rollsOf={({ rolls }) =>
        rolls.length > 0 && (
          <RollPills
            rolls={rolls.map((roll, index) => ({ ...roll, id: String(index) }))}
            disabled={disabled}
            onRoll={onRoll}
          />
        )
      }
      onChange={(change) => onChange((current) => ({ ...current, items: change(current.items) }))}
    />
  );
}
