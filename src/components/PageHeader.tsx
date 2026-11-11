import type { ReactNode } from "react";
import { PageTitle } from "./PageTitle";
import styles from "./PageHeader.module.css";

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, actions, children }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <PageTitle title={title} />
      <h1 className={styles.title}>{title}</h1>
      {children}
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
