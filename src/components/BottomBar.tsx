import type { ReactNode, ComponentProps, ElementType } from "react";

export function BottomBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav
      className="fixed inset-x-0 top-auto bottom-0 z-6 grid grid-flow-col auto-cols-[minmax(0,1fr)] gap-0.5 pt-1.5 px-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] bg-surface border-t border-line in-[:has([data-guide-steps])]:hidden"
      aria-label={label}
    >
      {children}
    </nav>
  );
}

export function BottomBarItem<T extends ElementType = "button">({
  as,
  ...props
}: { as?: T } & ComponentProps<T>) {
  const Tag: ElementType = as ?? "button";
  return (
    <Tag
      className="grid justify-items-center content-center gap-1 min-w-0 min-h-[54px] py-0 px-0.5 overflow-hidden [font:600_var(--text-bottom-bar)/1_var(--font-sans)] tracking-[-0.01em] not-data-live:text-muted data-live:text-on-brand data-live:bg-live whitespace-nowrap no-underline not-data-live:bg-transparent border-0 rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] [&_svg]:size-[22px] hover:not-aria-[current]:not-data-live:text-text hover:not-aria-[current]:not-data-live:bg-hover aria-[current]:text-text aria-[current]:bg-brand-soft aria-[current]:shadow-[inset_0_0_0_1px_var(--brand)] aria-[current]:[&_svg]:text-brand-ink focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-brand focus-visible:-outline-offset-2"
      {...props}
    />
  );
}
