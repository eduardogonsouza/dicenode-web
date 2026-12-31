import type { ReactNode } from "react";

export function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-4.5">
      {children}
    </div>
  );
}
