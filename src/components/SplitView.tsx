import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./SplitView.module.css";

interface SplitViewProps {
  list: ReactNode;
  detail: ReactNode;
  layout?: "index" | "wall";
  open?: boolean;
  back?: { to: string; label: string };
  pinned?: boolean;
}

export function SplitView({
  list,
  detail,
  layout = "index",
  open,
  back,
  pinned = true,
}: SplitViewProps) {
  const swaps = open !== undefined;
  return (
    <div className={styles.frame}>
      <div
        className={styles.split}
        data-layout={layout}
        data-swaps={swaps || undefined}
        data-open={open || undefined}
        data-pinned={pinned || undefined}
      >
        <div className={styles.list}>{list}</div>
        <div className={styles.detail}>
          {back && (
            <Link to={back.to} className={styles.back}>
              ← {back.label}
            </Link>
          )}
          {detail}
        </div>
      </div>
    </div>
  );
}
