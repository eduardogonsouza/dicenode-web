import { IconBolt } from "@tabler/icons-react";
import { RollCell } from "@/components/RollCell";
import { effortLeft, effortUnit } from "@/utils/characters/spending";
import type { CharacterData } from "@/types/character";

interface UseCellProps {
  data: CharacterData;
  verb: string;
  subject: string;
  cost: number;
  value: string;
  onUse: () => void;
}

export function UseCell({ data, verb, subject, cost, value, onUse }: UseCellProps) {
  const unit = effortUnit(data);
  const missing = cost - effortLeft(data);
  const lack = missing === 1 ? "falta 1" : `faltam ${missing}`;
  const price = `${cost} ${unit}`;
  return (
    <RollCell
      icon={IconBolt}
      caption={`${verb} · ${price}`}
      value={missing > 0 ? lack : value}
      label={
        missing > 0 ? `${verb} ${subject}: ${lack} ${unit}` : `${verb} ${subject} por ${price}`
      }
      disabled={missing > 0}
      onClick={onUse}
    />
  );
}
