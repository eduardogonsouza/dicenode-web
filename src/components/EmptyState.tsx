import type { ReactNode } from "react";
import type { Icon } from "@tabler/icons-react";
import styles from "@/styles/components.module.scss";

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
      className={[styles.emptyState, className].filter(Boolean).join(" ")}
      data-bare={bare || undefined}
    >
      {Glyph && (
        <span className={styles.emptyStateSeal} aria-hidden="true">
          <span className={styles.emptyStateShadow} />
          <Glyph className={styles.emptyStateGlyph} stroke={1.5} />
        </span>
      )}
      <h2 className={styles.emptyStateTitle}>{title}</h2>
      {children && <p className={styles.emptyStateText}>{children}</p>}
      {actions && <div className={styles.emptyStateActions}>{actions}</div>}
    </section>
  );
}
