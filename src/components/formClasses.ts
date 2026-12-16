export const FIELD_BASE =
  "[:where(&)]:[font:500_var(--text-lg)/1.5_var(--font-sans)] [:where(&)]:text-text [:where(&)]:bg-bg [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line [:where(&)]:rounded-md caret-brand [transition:border-color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out)] placeholder:text-muted [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:bg-[#000] [:where(&:enabled:not(:focus-visible,[readonly]))]:hover:border-muted [:where(&)]:focus-visible:border-transparent focus-visible:[outline:2px_solid_var(--brand)] [:where(&)]:focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:text-[color:var(--disabled-text)] disabled:bg-[var(--disabled-bg)] disabled:border-transparent";

export const EDITOR_FRAME =
  "min-h-24 text-text bg-bg border border-solid border-line rounded-md [transition:border-color_var(--duration-state)_var(--ease-out)] hover:not-focus-within:bg-[#000] hover:not-focus-within:border-muted focus-within:border-transparent focus-within:[outline:2px_solid_var(--brand)] focus-within:outline-offset-1";

export const DIALOG_FORM = "grid gap-[13px]";

export const FORM_ACTIONS = "flex flex-wrap justify-end gap-2.5 mt-[13px]";
