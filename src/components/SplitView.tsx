import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "@/styles/components.module.scss";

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
    <div className={styles.splitViewFrame}>
      <div
        className={styles.splitViewSplit}
        data-layout={layout}
        data-swaps={swaps || undefined}
        data-open={open || undefined}
        data-pinned={pinned || undefined}
      >
        <div className={styles.splitViewList}>{list}</div>
        <div className={styles.splitViewDetail}>
          {back && (
            <Link to={back.to} className={styles.splitViewBack} data-tone={tone}>
              ← {back.label}
            </Link>
          )}
          {detail}
        </div>
      </div>
    </div>
  );
}
