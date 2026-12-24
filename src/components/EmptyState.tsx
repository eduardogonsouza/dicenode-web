import type { ReactNode } from "react";
import type { Icon } from "@tabler/icons-react";

interface EmptyStateProps {
  title: string;
  icon?: Icon;
  children?: ReactNode;
  actions?: ReactNode;
  bare?: boolean;
  className?: string;
}

export function EmptyState({
  title,
  icon: Glyph,
  children,
  actions,
  bare = false,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={[
        "[:where(&)]:grid [:where(&)]:[flex:1_0_auto] [:where(&)]:[justify-items:center] [:where(&)]:content-center [:where(&)]:min-h-[min(52vh,460px)] [:where(&)]:p-[clamp(32px,7vw,64px)_clamp(18px,5vw,40px)] [:where(&)]:text-center [:where(&)]:text-text [:where(&)]:bg-surface [:where(&)]:border [:where(&)]:border-solid [:where(&)]:border-line [:where(&)]:rounded-lg data-bare:min-h-0 data-bare:py-[clamp(28px,6vw,48px)] data-bare:[background:none] data-bare:border-0",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      data-bare={bare || undefined}
    >
      {Glyph && (
        <span
          className="relative grid place-items-center w-18 h-18 mb-[var(--space-5)] overflow-hidden text-brand-ink bg-brand-soft rounded-lg"
          aria-hidden="true"
        >
          <span className="absolute bottom-4.5 left-[calc(50%_-_13px)] w-6.5 h-1 bg-[#00000040] rounded-[50%] animate-empty-state-shadow" />
          <Glyph className="relative w-8.5 h-8.5 animate-empty-state-roll" stroke={1.5} />
        </span>
      )}
      <h2 className="max-w-[28ch] m-0 [font:700_var(--text-xl)/1.25_var(--font-sans)] text-balance">
        {title}
      </h2>
      {children && (
        <p className="max-w-[54ch] m-[var(--space-2)_0_0] [font:400_var(--text-lg)/1.55_var(--font-sans)] text-muted text-pretty">
          {children}
        </p>
      )}
      {actions && (
        <div className="flex flex-wrap justify-center gap-[var(--space-2)] mt-[var(--space-6)]">
          {actions}
        </div>
      )}
    </section>
  );
}
