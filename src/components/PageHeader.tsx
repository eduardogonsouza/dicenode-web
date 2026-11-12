import type { ReactNode } from "react";
import { PageTitle } from "./PageTitle";
import styles from "./components.module.scss";

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({ title, actions, children }: PageHeaderProps) {
  return (
    <header className={styles.pageHeaderHeader}>
      <PageTitle title={title} />
      <h1 className={styles.pageHeaderTitle}>{title}</h1>
      {children}
      {actions && <div className={styles.pageHeaderActions}>{actions}</div>}
    </header>
  );
}
