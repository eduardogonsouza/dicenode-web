import { useState, type SetStateAction } from "react";
import { ArchiveSectionTitle } from "@/components/ArchiveParts";
import { BarLimitsCard, NumbersCard, RollsCard } from "@/components/BlockCards";
import { Notice } from "@/components/Notice";
import { RichField } from "@/components/RichField";
import { RollReadout } from "@/screens/Archive/components/RollReadout";
import type { BlockSheet } from "@/types/blockSheet";
import type { RollResult } from "@/types/dice";
import { rollDice } from "@/utils/dice/dice";
import { normalizeBlockSheet } from "@/utils/systems/blockSheet";

interface CreatureBlocksProps {
  data: Record<string, unknown>;
  notes: string;
  onData: (data: SetStateAction<Record<string, unknown>>) => void;
  onNotes: (notes: string) => void;
}

export function CreatureBlocks({ data, notes, onData, onNotes }: CreatureBlocksProps) {
  const [roll, setRoll] = useState<RollResult | null>(null);
  const { data: sheet, readOnly } = normalizeBlockSheet(data);
  const change = (action: SetStateAction<BlockSheet>) =>
    onData((current) => {
      const before = normalizeBlockSheet(current).data;
      const { v, bars, numbers, rolls } = typeof action === "function" ? action(before) : action;
      return { ...current, v, bars, numbers, rolls };
    });
  if (readOnly) {
    return (
      <Notice>
        Esta ficha foi salva por uma versão mais nova do site. Recarregue a página para editar.
      </Notice>
    );
  }
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <BarLimitsCard data={sheet} onChange={change} />
      <NumbersCard data={sheet} onChange={change} />
      <RollsCard data={sheet} onChange={change} onRoll={(request) => setRoll(rollDice(request))} />
      {roll && <RollReadout roll={roll} className="py-2 px-3 rounded-md" />}
      <section className="grid gap-1.5 mt-1">
        <ArchiveSectionTitle>Notas do mestre</ArchiveSectionTitle>
        <RichField
          label="Notas do mestre"
          value={notes}
          placeholder="De onde veio, como usar, o que os jogadores ainda não sabem"
          onChange={onNotes}
        />
      </section>
    </div>
  );
}
