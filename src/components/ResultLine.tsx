import { IconX } from "@tabler/icons-react";
import { plural } from "@/utils/format";
import type { ChosenFilter } from "@/types/browse";

const RESULT =
  "flex flex-wrap items-center gap-y-1.5 gap-x-3 [font:500_var(--text-md)/1.3_var(--font-sans)] text-muted [&_b]:font-bold [&_b]:text-text";
const CHIP =
  "inline-flex items-center gap-1.5 min-h-7 max-w-full wrap-anywhere py-0 pl-2.5 pr-2 [font:600_var(--text-sm)/1.2_var(--font-sans)] text-text bg-brand-soft border border-solid border-brand rounded-[var(--radius-pill)] cursor-pointer [transition:border-color_var(--duration-state)_var(--ease-out)] [&_svg]:size-3.5 [&_svg]:flex-none hover:bg-[#b026ff40] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2";

interface ResultLineProps {
  count: number;
  noun: readonly [string, string];
  chosen: readonly ChosenFilter[];
  onRemove: (key: string, value: string) => void;
}

export function ResultLine({ count, noun, chosen, onRemove }: ResultLineProps) {
  return (
    <div className={RESULT}>
      <b>{plural(count, ...noun)}</b>
      {chosen.map((filter) => (
        <button
          key={`${filter.key}:${filter.value}`}
          type="button"
          className={CHIP}
          aria-label={`Tirar o filtro ${filter.label}`}
          onClick={() => onRemove(filter.key, filter.value)}
        >
          {filter.label}
          <IconX aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
