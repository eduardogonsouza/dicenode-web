import type { ReactNode } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Link } from "react-router";
import styles from "@/styles/components.module.scss";

const STACKED_PANE = "@max-[861px]/split:static @max-[861px]/split:overflow-visible";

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
  const listHeight =
    layout === "index" && !swaps
      ? "@max-[861px]/split:h-[min(50dvh,420px)]"
      : "@max-[861px]/split:h-auto";
  const listShown = swaps && open ? "@max-[861px]/split:hidden" : "";
  const detailShown = swaps && !open ? "@max-[861px]/split:hidden" : "";
  return (
    <div className={styles.splitViewFrame}>
      <div
        className={`${styles.splitViewSplit} @max-[861px]/split:grid-cols-1`}
        data-layout={layout}
        data-swaps={swaps || undefined}
        data-open={open || undefined}
        data-pinned={pinned || undefined}
      >
        <div className={`${styles.splitViewList} ${STACKED_PANE} ${listHeight} ${listShown}`}>
          {list}
        </div>
        <div
          className={`${styles.splitViewDetail} ${STACKED_PANE} @max-[861px]/split:h-auto ${detailShown}`}
        >
          {back && (
            <Link
              to={back.to}
              className={`${styles.splitViewBack} @max-[861px]/split:inline-flex`}
              data-tone={tone}
            >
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
