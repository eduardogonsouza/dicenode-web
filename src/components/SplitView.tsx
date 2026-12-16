import type { ReactNode } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Link } from "react-router";

const SPLIT_VIEW_FRAME = "[container:split/inline-size] flex [flex:1_0_auto] flex-col min-w-0";

const SPLIT_VIEW_SPLIT = [
  "grid flex-[1_0_auto] gap-6 min-w-0 @min-[861px]/split:data-[layout=index]:grid-cols-[minmax(220px,300px)_minmax(0,1fr)]",
  "@min-[861px]/split:data-[layout=wall]:grid-cols-[minmax(0,1.25fr)_minmax(400px,1fr)] data-[layout=wall]:gap-7",
  "@max-[861px]/split:grid-cols-1",
].join(" ");

const PANE = "flex flex-col gap-4.5 min-w-0";
const PINNED_PANE = [
  "@min-[861px]/split:data-sticky:sticky @min-[861px]/split:data-sticky:top-[calc(var(--shell-bar)+16px)] data-sticky:self-start",
  "@min-[861px]/split:data-sticky:h-[calc(100dvh-var(--shell-bar)-40px)] @min-[861px]/split:data-sticky:overflow-y-auto",
  "@min-[861px]/split:data-sticky:[scrollbar-gutter:stable] @min-[861px]/split:data-sticky:[scrollbar-width:thin]",
  "@min-[861px]/split:data-sticky:[scrollbar-color:var(--line-strong)_transparent]",
].join(" ");
const SPLIT_VIEW_LIST = `${PANE} ${PINNED_PANE} @min-[861px]/split:in-[[data-layout]:not([data-pinned])]:h-[min(60dvh,440px)] @max-[861px]/split:in-[[data-layout=index]:not([data-swaps])]:h-[min(50dvh,420px)] @max-[861px]/split:in-[[data-swaps][data-open]]:hidden`;
const SPLIT_VIEW_DETAIL = `${PANE} ${PINNED_PANE} @max-[861px]/split:in-[[data-swaps]:not([data-open])]:hidden`;

const SPLIT_VIEW_BACK = [
  "hidden self-start items-center gap-1.5 min-h-11 [font:700_var(--text-sm)/1_var(--font-sans)] underline",
  "[text-underline-offset:4px] text-text [text-decoration-color:var(--line-strong)]",
  "hover:[text-decoration-color:var(--brand-ink)] @max-[861px]/split:inline-flex",
].join(" ");

interface SplitViewProps {
  list: ReactNode;
  detail: ReactNode;
  layout?: "index" | "wall";
  open?: boolean;
  back?: { to: string; label: string };
  pinned?: boolean;
  tone?: "desk" | "paper";
}

export function SplitView({
  list,
  detail,
  layout = "index",
  open,
  back,
  pinned = true,
  tone = "desk",
}: SplitViewProps) {
  const swaps = open !== undefined;
  return (
    <div className={SPLIT_VIEW_FRAME}>
      <div
        className={SPLIT_VIEW_SPLIT}
        data-layout={layout}
        data-swaps={swaps || undefined}
        data-open={open || undefined}
        data-pinned={pinned || undefined}
      >
        <div className={SPLIT_VIEW_LIST} data-sticky={(pinned && layout === "index") || undefined}>
          {list}
        </div>
        <div className={SPLIT_VIEW_DETAIL} data-sticky={(pinned && layout === "wall") || undefined}>
          {back && (
            <Link to={back.to} className={SPLIT_VIEW_BACK} data-tone={tone}>
              <IconArrowLeft aria-hidden="true" />
              {back.label}
            </Link>
          )}
          {detail}
        </div>
      </div>
    </div>
  );
}
