import { createContext, useContext, type ReactNode } from "react";

export const ShellTitle = createContext<string | null>(null);
export const ShellHint = createContext<string | null>(null);

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
  hint?: ReactNode;
  beside?: boolean;
}

export function PageHeader({ title, actions, children, hint, beside }: PageHeaderProps) {
  const shownInShell = useContext(ShellTitle) === title;
  const shellHint = useContext(ShellHint);
  const text = shellHint ?? hint;
  return (
    <header className="grid grid-cols-[minmax(0,1fr)] gap-4 mb-4 max-md:in-[:has([data-guide-page])]:hidden print:hidden">
      <PageTitle title={title} />
      <div
        className="flex items-center gap-2 max-md:flex-wrap max-md:items-start data-in-shell:sr-only"
        data-in-shell={shownInShell || undefined}
      >
        <div
          className="flex-1 min-w-0 max-md:data-many:basis-full"
          data-many={(Boolean(actions) && !beside) || undefined}
        >
          <h1 className="m-0 [font:700_var(--text-2xl)/1.15_var(--font-sans)] max-md:text-[length:var(--text-nav-title-sm)] tracking-[-0.01em] wrap-anywhere text-text">
            {title}
          </h1>
          {text && (
            <p className="max-w-[64ch] mt-1 mx-0 mb-0 [font:500_var(--text-md)/1.35_var(--font-sans)] text-muted">
              {text}
            </p>
          )}
        </div>
        {actions && (
          <div
            className="flex flex-wrap items-center gap-2 max-md:not-data-beside:w-full max-md:not-data-beside:*:flex-1 max-md:not-data-beside:*:px-3 max-md:not-data-beside:*:nth-3:basis-full empty:hidden"
            data-beside={beside || undefined}
          >
            {actions}
          </div>
        )}
      </div>
      {children}
    </header>
  );
}

export function PageTitle({ title }: { title?: string }) {
  return <title>{title ? `${title} · DiceNode` : "DiceNode"}</title>;
}
