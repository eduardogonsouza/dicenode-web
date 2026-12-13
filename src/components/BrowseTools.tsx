import type { ReactNode } from "react";
import styles from "@/styles/browse.module.scss";

export function BrowseTools({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${styles.browseTools} max-sm:gap-x-2 max-sm:gap-y-2.5 max-sm:[&>nav]:basis-full max-sm:[&_[data-browse-search]]:flex-[1_1_0] max-sm:[&_[data-browse-search]]:max-w-none max-sm:[&_[data-view-item]]:px-2.5 max-sm:[&_[data-view-text]]:hidden`}
      data-browse-tools=""
    >
      {children}
    </div>
  );
}
