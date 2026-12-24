interface ForgeChipProps {
  label: string;
  count: number;
  pressed: boolean;
  onClick: () => void;
}

export function ForgeChip({ label, count, pressed, onClick }: ForgeChipProps) {
  return (
    <button
      type="button"
      className="inline-flex flex-none items-center gap-1.5 min-h-[var(--control-height,36px)] py-0 px-3.5 [font:600_var(--text-sm)/1_var(--font-sans)] text-text bg-raised border border-solid border-line-strong [border-radius:var(--radius-pill)] cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_span]:text-muted [&_span]:tabular-nums hover:not-aria-pressed:bg-hover-raised hover:not-aria-pressed:border-muted aria-pressed:bg-brand-soft aria-pressed:border-brand aria-pressed:[box-shadow:inset_0_0_0_1px_var(--brand)] [&[aria-pressed=true]_span]:text-text [@media(hover:hover)]:[&[aria-pressed=true]:hover]:bg-[#b026ff40] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]"
      aria-pressed={pressed}
      onClick={onClick}
    >
      {label} <span>{count}</span>
    </button>
  );
}
