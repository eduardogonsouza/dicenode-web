import type { ReactNode } from "react";

export function BrowseTools({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 min-w-0 empty:hidden">{children}</div>;
}

export function BrowseSearch({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2 min-w-0 w-[380px] max-md:w-full [&>:first-child]:flex-1">
      {children}
    </div>
  );
}
