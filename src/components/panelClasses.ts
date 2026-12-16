export const PANEL_BODY = "grid gap-1";

export const PANEL_SECTION = "grid gap-1 mt-2.5";

export const PANEL_SECTION_TITLE =
  "mt-0 mx-0 mb-0.5 [font:600_var(--text-xs)/24px_var(--font-sans)] border-b border-line-strong";

export const PANEL_ACTIONS = "flex flex-wrap items-center gap-x-3 gap-y-0.5";

export const PANEL_INLINE = "flex items-center gap-2 [&>input]:flex-1";

export const PANEL_LIST = "m-0 p-0 list-none";

export const PANEL_FILE_INPUT = "sr-only";

const INK_BASE = [
  "flex-none [font:600_var(--text-sm)/1_var(--font-sans)] border rounded-md cursor-pointer",
  "disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
].join(" ");

export const PANEL_INK_SIZE = "h-[30px] px-3";

export const PANEL_INK = `${INK_BASE} text-on-brand bg-brand border-transparent hover:not-disabled:bg-brand-dark`;

export const PANEL_INK_SECONDARY = `${INK_BASE} text-text bg-raised border-line-strong hover:not-disabled:bg-hover-raised hover:not-disabled:border-muted`;

export const PANEL_MUTED =
  "m-0 max-w-[64ch] [font:500_var(--text-lg)/1.5_var(--font-sans)] text-muted";
export const PANEL_ERROR =
  "flex basis-full items-baseline gap-2 m-0 [font:700_var(--text-lg)/1.45_var(--font-sans)] text-text before:[content:'!'_/_''] before:flex-none before:grid before:place-items-center before:size-[18px] before:[font:800_var(--text-xs)/1_var(--font-sans)] before:text-bg before:bg-text before:translate-y-0.5";
