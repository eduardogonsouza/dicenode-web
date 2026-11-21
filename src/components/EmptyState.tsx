import type { ReactNode } from "react";
import styles from "@/styles/components.module.scss";

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function EmptyState({ title, children, actions, className }: EmptyStateProps) {
  return (
    <section className={[styles.emptyStateEmpty, className].filter(Boolean).join(" ")}>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {actions}
    </section>
  );
}
