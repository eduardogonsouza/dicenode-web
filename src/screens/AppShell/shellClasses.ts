export const SHELL_FOCUS =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2";

const SHELL_STATE_TRANSITION =
  "[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]";

const NOTE_BASE = [
  "flex items-center gap-[11px] px-2.5 [font:600_var(--text-lg)/1.2_var(--font-sans)] text-muted no-underline bg-transparent border-0 rounded-md cursor-pointer",
  "[&_svg]:flex-none [&_svg]:size-[19px]",
  SHELL_STATE_TRANSITION,
  SHELL_FOCUS,
].join(" ");

const NOTE_FOLDED =
  "md:in-data-collapsed:justify-center md:in-data-collapsed:w-11 md:in-data-collapsed:min-h-11 md:in-data-collapsed:p-0";

export const SHELL_NOTE = [
  NOTE_BASE,
  "relative flex-none min-h-10",
  "hover:not-aria-[current=page]:text-text hover:not-aria-[current=page]:bg-hover",
  "aria-[current=page]:text-text aria-[current=page]:bg-brand-soft aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current=page]:[&_svg]:text-brand-ink",
  NOTE_FOLDED,
].join(" ");

export const SHELL_TOGGLE = [
  NOTE_BASE,
  "relative min-h-[var(--control-height,40px)] hover:text-text hover:bg-hover",
  NOTE_FOLDED,
].join(" ");

export const SHELL_NOTE_LABEL = [
  "md:in-data-collapsed:absolute md:in-data-collapsed:top-1/2 md:in-data-collapsed:left-[calc(100%+12px)] md:in-data-collapsed:z-1",
  "md:in-data-collapsed:px-[11px] md:in-data-collapsed:py-[7px] md:in-data-collapsed:[font:700_var(--text-md)/1_var(--font-sans)] md:in-data-collapsed:whitespace-nowrap",
  "md:in-data-collapsed:text-text md:in-data-collapsed:bg-surface md:in-data-collapsed:border md:in-data-collapsed:border-line-strong md:in-data-collapsed:rounded-sm md:in-data-collapsed:shadow-md",
  "md:in-data-collapsed:opacity-0 md:in-data-collapsed:pointer-events-none md:in-data-collapsed:[translate:-4px_-50%]",
  "md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:opacity-100 md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:[translate:0_-50%]",
  "md:in-data-collapsed:motion-safe:[transition:opacity_160ms_var(--ease-out),translate_200ms_var(--ease-out)]",
].join(" ");

export const SHELL_SECTION =
  "m-0 py-0.5 px-2.5 [font:600_var(--text-xs)/1.4_var(--font-sans)] text-muted";
