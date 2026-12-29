import type { ReactNode } from "react";

export function StepBody({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 content-start gap-3.5 min-h-0 overflow-y-auto pt-0.5 px-6 pb-5 max-sm:px-4 wrap-anywhere">
      {children}
    </div>
  );
}

export function StepFoot({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-none items-center gap-4 py-3.5 px-6 border-t border-line [&>:first-child]:flex-1 [&>:first-child]:min-w-0 max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>:first-child:empty]:hidden max-sm:px-4 max-sm:pb-[calc(18px+env(safe-area-inset-bottom))]">
      {children}
    </div>
  );
}

export function StepActions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-none gap-2 max-sm:[&>:last-child]:flex-1 max-sm:[&>[data-text-button]]:min-h-11">
      {children}
    </div>
  );
}
