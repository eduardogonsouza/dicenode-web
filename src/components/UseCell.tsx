import { IconBolt } from "@tabler/icons-react";
import { ROLL_CELL } from "@/components/sheetClasses";
import { effortLeft, effortUnit } from "@/utils/characters/spending";
import type { CharacterData } from "@/types/character";

interface UseCellProps {
  data: CharacterData;
  verb: string;
  subject: string;
  cost: number;
  hasMore?: boolean;
  value: string;
  onUse: () => void;
}

export function UseCell({
  data,
  verb,
  subject,
  cost,
  hasMore = false,
  value,
  onUse,
}: UseCellProps) {
  const unit = effortUnit(data);
  const missing = cost - effortLeft(data);
  const price = `${cost}${hasMore ? "+" : ""} ${unit}`;
  return (
    <button
      type="button"
      className={ROLL_CELL}
      aria-label={
        missing > 0
          ? `${verb} ${subject}: faltam ${missing} ${unit}`
          : `${verb} ${subject} por ${price}`
      }
      disabled={missing > 0}
      onClick={onUse}
    >
      <small>{`${verb} · ${price}`}</small>{" "}
      <span>
        <IconBolt aria-hidden="true" />
        {missing > 0 ? `faltam ${missing}` : value}
      </span>
    </button>
  );
}
