import type { ReactNode } from "react";
import styles from "@/styles/browse.module.scss";

export function BrowseTools({ children }: { children: ReactNode }) {
  return (
    <div className={styles.browseTools} data-browse-tools="">
      {children}
    </div>
  );
}
