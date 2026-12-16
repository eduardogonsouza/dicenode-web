import { createContext, useContext, type ReactNode } from "react";

const PAGE_HEADER_HEADER = "mb-6";

const PAGE_HEADER_TITLE =
  "data-in-shell:sr-only m-0 [font:700_var(--text-empty-title)/1.15_var(--font-sans)] [letter-spacing:-0.01em] wrap-anywhere text-text not-data-in-shell:[&:not(:last-child,:has(+[data-page-header-hint]))]:mb-[var(--space-6)]";

const PAGE_HEADER_HINT = [
  "max-w-[64ch] m-[var(--space-1)_0_var(--space-5)] [font:400_var(--text-lg)/1.45_var(--font-sans)] text-muted [&_a]:text-text",
  "[&_a]:underline [&_a]:[text-decoration-color:var(--line-strong)] [&_a]:[text-underline-offset:3px]",
  "[@media(hover:hover)]:[&_a:hover]:[text-decoration-color:var(--brand-ink)]",
].join(" ");

const PAGE_HEADER_ACTIONS =
  "flex flex-wrap gap-[var(--space-2)] ml-auto max-sm:basis-full max-sm:ml-0 max-sm:*:flex-auto max-sm:*:justify-center";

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
    <header className={PAGE_HEADER_HEADER}>
      <PageTitle title={title} />
      <h1 data-in-shell={shownInShell || undefined} className={PAGE_HEADER_TITLE}>
        {title}
      </h1>
      {hint && !shownInShell && (
        <p data-page-header-hint="" className={PAGE_HEADER_HINT}>
          {hint}
        </p>
      )}
      {children}
      {actions && <div className={PAGE_HEADER_ACTIONS}>{actions}</div>}
    </header>
  );
}

export function PageTitle({ title }: { title?: string }) {
  return <title>{title ? `${title} · DiceNode` : "DiceNode"}</title>;
}
