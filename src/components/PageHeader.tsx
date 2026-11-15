import type { ReactNode } from "react";
import styles from "@/styles/components.module.scss";

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
  hint?: ReactNode;
}

export function PageHeader({ title, actions, children, hint }: PageHeaderProps) {
  return (
    <header className={styles.pageHeaderHeader}>
      <PageTitle title={title} />
      <h1 className={styles.pageHeaderTitle}>{title}</h1>
      {children}
      {actions && <div className={styles.pageHeaderActions}>{actions}</div>}
      {hint && <p className={styles.pageHeaderHint}>{hint}</p>}
    </header>
  );
}

export function PageTitle({ title }: { title?: string }) {
  return <title>{title ? `${title} · DiceNode` : "DiceNode"}</title>;
}
