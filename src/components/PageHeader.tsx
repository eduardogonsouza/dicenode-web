import { createContext, useContext, type ReactNode } from "react";

export const ShellTitle = createContext<string | null>(null);

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
  hint?: ReactNode;
}

export function PageHeader({ title, actions, children, hint }: PageHeaderProps) {
  const shownInShell = useContext(ShellTitle) === title;
  return (
    <header className="mb-6">
      <PageTitle title={title} />
      <h1
        data-in-shell={shownInShell || undefined}
        className="data-in-shell:sr-only m-0 [font:700_var(--text-empty-title)/1.15_var(--font-sans)] [letter-spacing:-0.01em] wrap-anywhere text-text not-data-in-shell:[&:not(:last-child,:has(+[data-page-header-hint]))]:mb-[var(--space-6)]"
      >
        {title}
      </h1>
      {hint && !shownInShell && (
        <p
          data-page-header-hint=""
          className="max-w-[64ch] m-[var(--space-1)_0_var(--space-5)] [font:400_var(--text-lg)/1.45_var(--font-sans)] text-muted [&_a]:text-text [&_a]:underline [&_a]:[text-decoration-color:var(--line-strong)] [&_a]:[text-underline-offset:3px] [@media(hover:hover)]:[&_a:hover]:[text-decoration-color:var(--brand-ink)]"
        >
          {hint}
        </p>
      )}
      {children}
      {actions && (
        <div className="flex flex-wrap gap-[var(--space-2)] ml-auto max-sm:basis-full max-sm:ml-0 max-sm:*:flex-auto max-sm:*:justify-center">
          {actions}
        </div>
      )}
    </header>
  );
}

export function PageTitle({ title }: { title?: string }) {
  return <title>{title ? `${title} · DiceNode` : "DiceNode"}</title>;
}
