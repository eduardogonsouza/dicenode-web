import type { ReactNode } from "react";
import styles from "@/styles/components.module.scss";

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}

export function EmptyState({ title, children, actions }: EmptyStateProps) {
  return (
    <section className={styles.emptyStateEmpty}>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {actions}
    </section>
  );
}
