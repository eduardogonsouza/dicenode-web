export const ARCHIVE = "flex flex-col gap-4.5";

export const ARCHIVE_PAGE =
  "rounded-lg relative grid [flex:1_0_auto] content-start gap-1 p-[24px_28px_26px] text-text bg-surface [box-shadow:var(--shadow-md)]";

export const ARCHIVE_PORTRAIT_PLATE = [
  "rounded-lg grid place-items-center h-[176px] bg-bg",
  "[background-image:linear-gradient(color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px),linear-gradient(90deg,color-mix(in_srgb,var(--line-strong)_20%,transparent)_1px,transparent_1px)]",
  "[background-size:44px_44px] [background-position:center]",
].join(" ");

export const ARCHIVE_OBJECT_ART =
  "grid place-items-center h-24 bg-bg [&_img]:max-w-[90%] [&_img]:max-h-21.5 [&_img]:object-contain";

export const ARCHIVE_SECTION = "grid gap-1.5 mt-4";

export const ARCHIVE_SECTION_TITLE =
  "m-0 pb-1.5 [font:700_var(--text-lg)/1.3_var(--font-sans)] text-text [border-bottom:1px_solid_var(--line)]";

export const ARCHIVE_NAME_LINE = "grid gap-0.5 mt-3.5";

export const ARCHIVE_NAME_INPUT = [
  "w-full min-w-0 p-0 [font:800_var(--text-nav-title)/1.15_var(--font-sans)] [letter-spacing:-0.015em] text-text",
  "[background:none] border-0 [border-bottom:2px_solid_transparent] hover:not-focus-visible:[border-bottom-color:var(--line)]",
  "focus-visible:[outline:none] focus-visible:[border-bottom-color:var(--line-strong)]",
].join(" ");

export const ARCHIVE_META =
  "flex flex-wrap gap-[4px_14px] m-0 [font:400_var(--text-sm)/26px_var(--font-sans)] text-muted";

export const ARCHIVE_STATUS = "ml-auto font-bold";

export const ARCHIVE_INK_BUTTON = [
  "justify-self-start h-7 py-0 px-2.5 [font:600_var(--text-xs)/1_var(--font-sans)] text-on-brand bg-brand border-0",
  "hover:not-disabled:bg-brand-dark disabled:text-muted disabled:bg-raised focus-visible:outline-brand",
].join(" ");

export const ARCHIVE_PAGE_FOOT =
  "flex flex-wrap gap-[4px_18px] mt-5.5 pt-2 [border-top:1px_solid_var(--line)]";

export const ARCHIVE_WALL = "grid gap-7.5";

export const ARCHIVE_GROUP = "min-w-0";

export const ARCHIVE_GROUP_TITLE =
  "flex items-center gap-2 m-[0_0_12px] [font:600_var(--text-xs)/1.2_var(--font-sans)] text-text data-element:[color:color-mix(in_oklab,var(--element)_50%,var(--text))]";

export const ARCHIVE_COUNT =
  "[font:400_var(--text-sm)/1_var(--font-stencil)] [letter-spacing:0] text-muted";
