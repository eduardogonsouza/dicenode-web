import { PANEL_LIST } from "@/components/panelClasses";

export const ATTRIBUTE_INPUT = [
  "block w-[10cqi] h-[12.5cqi] min-h-0 mb-[0.6cqi] p-0",
  "[font:400_var(--text-attribute)/12.5cqi_var(--font-stencil)]",
  "pointer-coarse:text-[length:var(--text-attribute)]! text-center text-text bg-transparent border-0",
  "border-b-[1.5px] border-dashed border-line shadow-none cursor-text focus:bg-bg focus-visible:outline-solid",
  "focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2",
  "focus-visible:border-b-transparent",
].join(" ");

export const LABELLED =
  "grid content-start gap-1.5 [&>span]:[font:600_var(--text-xs)/1.2_var(--font-sans)] [&>span]:text-muted";

export const CARD_FOOT_ACTIONS = "flex flex-wrap items-center gap-y-2 gap-x-3.5";

export const ENTRIES = `${PANEL_LIST} grid gap-1.5`;

export const ROLL_CELL = [
  "inline-grid justify-items-center content-center gap-1 min-w-[78px] in-data-hand-attacks:min-w-0",
  "min-h-12 py-[5px] px-2.5 text-text bg-bg border border-line-strong rounded-sm",
  "[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "[&_small]:[font:600_var(--text-xs)/1_var(--font-sans)] [&_small]:text-muted",
  "[&_small]:[transition:color_var(--duration-state)_var(--ease-out)] [&_span]:inline-flex",
  "[&_span]:items-center [&_span]:gap-[5px] [&_span]:whitespace-nowrap",
  "[&_span]:[font:400_var(--text-display-sm)/1_var(--font-stencil)] [&_svg]:flex-none",
  "[&_svg]:size-[15px] hover:enabled:bg-[#000] hover:enabled:border-muted disabled:border-dashed",
  "disabled:text-muted focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2",
].join(" ");

export const SHEET_NOTE = "m-0 [font:400_var(--text-xs)/1.5_var(--font-sans)] text-muted";

export const RICH_LIST = "grid gap-1 mt-0.5 mx-0 mb-0 pl-[18px] [&_b]:font-bold";

export const SHEET_PAPER = "grid p-[26px] max-md:p-5 rounded-lg text-text bg-surface";
