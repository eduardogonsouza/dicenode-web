import type { ReactNode } from "react";

const TOOLS =
  "order-2 flex basis-full flex-wrap items-center gap-x-4 gap-y-3 min-w-0 max-sm:gap-x-2 max-sm:gap-y-2.5 max-sm:[&>nav]:basis-full max-md:[&_[data-browse-search]]:flex-[1_1_0] max-md:[&_[data-browse-search]]:max-w-none";

export function BrowseTools({ children }: { children: ReactNode }) {
  return (
    <div className={TOOLS} data-browse-tools="">
      {children}
    </div>
  );
}
