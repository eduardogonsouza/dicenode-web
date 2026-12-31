import { PickMany as PickManyCards, type SetValue } from "@/components/FormControls";
import type { CreatedValues } from "@/types/character";
import { readWords, writeList } from "@/utils/campaigns/homebrew/homebrewLists";

interface PickManyProps {
  label: string;
  field: string;
  values: CreatedValues;
  options: readonly { value: string; label: string; detail?: string }[];
  onSet: SetValue;
}

export function PickMany({ label, field, values, options, onSet }: PickManyProps) {
  const chosen = readWords(values[field]);
  const toggle = (value: string) =>
    onSet(
      field,
      writeList(
        chosen.includes(value) ? chosen.filter((entry) => entry !== value) : [...chosen, value],
      ),
    );
  return (
    <div className="grid content-start gap-1.5 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-[4px_12px]">
        <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">{label}</span>
        <span className="[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          {chosen.length === 1 ? "1 escolhida" : `${chosen.length} escolhidas`} · toque para marcar
        </span>
      </div>
      <PickManyCards label={label} options={options} chosen={chosen} onToggle={toggle} />
    </div>
  );
}
