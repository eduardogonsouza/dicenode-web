import { createContext, useContext, type ReactNode } from "react";
import styles from "@/styles/components.module.scss";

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
    <header className={styles.pageHeaderHeader}>
      <PageTitle title={title} />
      <h1 className={shownInShell ? styles.pageHeaderTitleHidden : styles.pageHeaderTitle}>
        {title}
      </h1>
      {hint && !shownInShell && <p className={styles.pageHeaderHint}>{hint}</p>}
      {children}
      {actions && (
        <div
          className={`${styles.pageHeaderActions} max-sm:basis-full max-sm:ml-0 max-sm:*:flex-auto max-sm:*:justify-center`}
        >
          {actions}
        </div>
      )}
    </header>
  );
}

export function PageTitle({ title }: { title?: string }) {
  return <title>{title ? `${title} · DiceNode` : "DiceNode"}</title>;
}
