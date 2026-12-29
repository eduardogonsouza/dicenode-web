import { IconDice5 } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { DicePicker } from "@/components/DicePicker";
import { PanelNote } from "@/components/PanelText";
import { PopupSheet } from "@/components/PopupSheet";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { RollRequest, RollResult } from "@/types/dice";

interface DiceButtonProps {
  roll: RollResult | null;
  busy?: boolean;
  onRoll: (request: RollRequest) => void;
  status?: ReactNode;
}

export function DiceButton({ roll, busy, onRoll, status }: DiceButtonProps) {
  return (
    <PopupSheet
      title="Rolar dados"
      narrow
      trigger={
        <>
          <IconDice5 aria-hidden="true" />
          <span>Dados</span>
        </>
      }
    >
      <div className="grid gap-3 py-4 px-5">
        <div className="grid content-center gap-1.5 min-h-[68px]">
          {roll ? (
            <RollReadout roll={roll} className="py-2.5 px-3 rounded-md" />
          ) : (
            <PanelNote>Toque nos dados que quer jogar e depois em Rolar.</PanelNote>
          )}
          {status}
        </div>
        <DicePicker busy={busy} onRoll={onRoll} />
      </div>
    </PopupSheet>
  );
}
