export const MEMBER_LIST = [
  "grid gap-2.5 m-0 p-0 list-none in-data-campaign-group:gap-0",
  "in-data-campaign-group:[&>li:not(:last-child)]:border-b in-data-campaign-group:[&>li:not(:last-child)]:border-solid in-data-campaign-group:[&>li:not(:last-child)]:border-line",
].join(" ");

const MEMBER_FRAME =
  "p-3 border border-line rounded-md in-data-campaign-group:px-0 in-data-campaign-group:border-0";

export const MEMBER_CARD = `${MEMBER_FRAME} bg-bg in-data-campaign-group:bg-transparent`;

export const MEMBER_WAITING = `${MEMBER_FRAME} bg-transparent border-dashed`;

export const MEMBER_HEAD = "flex flex-wrap items-center gap-x-3 gap-y-2.5";

export const MEMBER_WHO = "grid flex-[1_1_180px] gap-0.5 min-w-0";

export const MEMBER_NAME = "[font:800_var(--text-control)/1.25_var(--font-sans)] wrap-anywhere";

export const MEMBER_HINT = "[font:400_var(--text-md)/1.35_var(--font-sans)] text-muted";

export const MEMBER_FIELD = "grid gap-1.5 min-w-0";

export const MEMBER_LABEL = "p-0 [font:700_var(--text-xs)/1.2_var(--font-sans)] text-muted";
