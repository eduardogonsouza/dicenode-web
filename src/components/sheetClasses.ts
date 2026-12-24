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

export const ENTRIES = `${PANEL_LIST} grid gap-1.5`;

export const SHEET_NOTE = "m-0 [font:400_var(--text-xs)/1.5_var(--font-sans)] text-muted";

export const RICH_LIST = "grid gap-1 mt-0.5 mx-0 mb-0 pl-[18px] [&_b]:font-bold";

export const SHEET_PAPER = "grid p-[26px] max-md:p-5 rounded-lg text-text bg-surface";
