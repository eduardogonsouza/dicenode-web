import type { ComponentProps, ReactNode } from "react";

export function OptionList({ children, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      className="rounded-lg grid grid-cols-1 m-0 p-0 list-none text-text bg-surface shadow-md [&>li+li]:border-t [&>li+li]:border-line [&>li[data-open]]:bg-brand-soft [&>li[data-open]]:shadow-[inset_0_0_0_1px_var(--brand)] [&>li:first-child]:rounded-t-lg [&>li:last-child]:rounded-b-lg"
      {...props}
    >
      {children}
    </ul>
  );
}

export function WizardOptionRow({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="grid grid-cols-1 gap-[3px] w-full min-h-14 py-2.5 px-3.5 text-left text-inherit bg-transparent border-0 cursor-pointer aria-[current=true]:bg-brand-soft [li:not([data-open])>&]:not-aria-[current=true]:hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-4px] [li:first-child>&]:rounded-t-lg [li:last-child:not([data-open])>&]:rounded-b-lg"
      {...props}
    >
      {children}
    </button>
  );
}

export function OptionName({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 [font:800_var(--text-control)/1.15_var(--font-sans)] [&_svg]:size-4 [&_svg]:flex-none">
      {children}
    </span>
  );
}

export function ChosenNote({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 m-0 px-3 py-2 text-text border border-line-strong rounded-md [font:600_var(--text-xs)/1_var(--font-sans)] [&_svg]:size-4">
      {children}
    </p>
  );
}
