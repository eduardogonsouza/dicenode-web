const INK_BASE = [
  "flex-none [font:600_var(--text-sm)/1_var(--font-sans)] border rounded-md cursor-pointer",
  "disabled:cursor-not-allowed disabled:text-(--disabled-text) disabled:bg-(--disabled-bg) disabled:border-transparent",
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:outline-offset-2",
].join(" ");

export const PANEL_INK_SIZE = "h-[30px] px-3";

export const PANEL_INK = `${INK_BASE} text-on-brand bg-brand border-transparent hover:not-disabled:bg-brand-dark`;

export const PANEL_INK_SECONDARY = `${INK_BASE} text-text bg-raised border-line-strong hover:not-disabled:bg-hover-raised hover:not-disabled:border-muted`;
