import type { ReactNode } from "react";
import styles from "@/styles/components.module.scss";

export const bottomBarItemClass = styles.bottomBarItem ?? "";

export function BottomBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav className={styles.bottomBar} aria-label={label}>
      {children}
    </nav>
  );
}
