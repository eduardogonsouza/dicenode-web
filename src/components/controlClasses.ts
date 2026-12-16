export const ICON_BUTTON_ICON = [
  "[:where(&)]:grid [:where(&)]:flex-none [:where(&)]:place-items-center [:where(&)]:w-[var(--control-height,32px)]",
  "[:where(&)]:h-[var(--control-height,32px)] [:where(&)]:p-0 [:where(&)]:text-text [:where(&)]:bg-raised [:where(&)]:border",
  "[:where(&)]:border-solid [:where(&)]:border-line-strong [:where(&)]:rounded-sm [:where(&)]:cursor-pointer",
  "[:where(&)]:[transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "hover:not-disabled:bg-hover-raised hover:not-disabled:border-muted disabled:cursor-not-allowed",
  "[:where(&)]:disabled:[color:var(--disabled-text)] disabled:[background:var(--disabled-bg)] disabled:[border-color:transparent]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] [:where(&)_svg]:w-4 [:where(&)_svg]:h-4",
].join(" ");

export const SHEET_INLINE_ACTIONS = "flex flex-wrap items-center gap-[8px_18px]";

export const FORM_CONTROLS_LABEL = "[font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted";
