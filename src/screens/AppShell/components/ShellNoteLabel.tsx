import type { ReactNode } from "react";

interface ShellNoteLabelProps {
  className?: string;
  children: ReactNode;
}

export function ShellNoteLabel({ className = "", children }: ShellNoteLabelProps) {
  return (
    <span
      className={`min-w-0 truncate md:in-data-collapsed:fixed md:in-data-collapsed:left-[calc(var(--menu-width)+8px)] md:in-data-collapsed:z-1 md:in-data-collapsed:px-[11px] md:in-data-collapsed:py-[7px] md:in-data-collapsed:[font:700_var(--text-md)/1_var(--font-sans)] md:in-data-collapsed:text-text md:in-data-collapsed:bg-surface md:in-data-collapsed:border md:in-data-collapsed:border-line-strong md:in-data-collapsed:rounded-sm md:in-data-collapsed:shadow-md md:in-data-collapsed:opacity-0 md:in-data-collapsed:pointer-events-none md:in-data-collapsed:[translate:-4px_0] md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:opacity-100 md:in-data-collapsed:[:is(:hover,:focus-visible)>&]:[translate:0_0] md:in-data-collapsed:motion-safe:[transition:opacity_160ms_var(--ease-out),translate_200ms_var(--ease-out)] ${className}`}
    >
      {children}
    </span>
  );
}
