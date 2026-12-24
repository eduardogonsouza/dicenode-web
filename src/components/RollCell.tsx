import type { Icon } from "@tabler/icons-react";

interface RollCellProps {
  icon: Icon;
  caption: string;
  value: string;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

export function RollCell({ icon: Glyph, caption, value, label, disabled, onClick }: RollCellProps) {
  return (
    <button
      type="button"
      className="inline-grid justify-items-center content-center gap-1 min-w-24 in-data-hand-attacks:min-w-0 min-h-12 py-[5px] px-3 text-text bg-bg border border-line-strong rounded-sm [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] hover:enabled:bg-[#000] hover:enabled:border-muted disabled:border-dashed disabled:text-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <small className="[font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted [transition:color_var(--duration-state)_var(--ease-out)]">
        {caption}
      </small>{" "}
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap [font:400_var(--text-lg)/1_var(--font-stencil)]">
        <Glyph className="flex-none size-[15px]" aria-hidden="true" />
        {value}
      </span>
    </button>
  );
}
