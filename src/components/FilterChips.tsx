import type { ReactNode } from "react";
import { ElementMark } from "@/components/ElementMark";

interface FilterChip<T extends string> {
  value: T;
  label: ReactNode;
  element?: string;
  count?: number;
}

interface FilterChipsProps<T extends string> {
  label: string;
  options: readonly FilterChip<T>[];
  value: T | readonly T[] | null;
  onChange: (value: T) => void;
}

export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: FilterChipsProps<T>) {
  const chosen = [value].flat();
  return (
    <div
      className="flex flex-wrap items-center gap-2 max-md:gap-1.5"
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="inline-flex items-center gap-2 min-h-[max(36px,var(--control-height,0px))] px-3.5 max-md:px-3 [font:600_var(--text-sm)/1.35_var(--font-sans)] whitespace-nowrap text-muted bg-surface border border-line rounded-(--radius-pill) cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] aria-pressed:hover:bg-[#b026ff40] not-aria-pressed:hover:text-text not-aria-pressed:hover:bg-black not-aria-pressed:hover:border-line-strong focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
          aria-pressed={chosen.includes(option.value)}
          onClick={() => onChange(option.value)}
        >
          {option.element && <ElementMark element={option.element} />}
          {option.label}
          {option.count !== undefined && (
            <span className="[font:400_var(--text-xs)/1_var(--font-stencil)]">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
