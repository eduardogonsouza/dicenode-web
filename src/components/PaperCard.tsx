import type { ReactNode } from "react";
import styles from "./PaperCard.module.css";

interface PaperCardProps {
  label: string;
  title?: string;
  meta?: ReactNode;
  children?: ReactNode;
}

export function PaperCard({ label, title, meta, children }: PaperCardProps) {
  return (
    <section className={styles.card} aria-label={label}>
      <header className={styles.head} data-named={title !== undefined || undefined}>
        <h2>{title ?? label}</h2>
        {meta !== undefined && <span>{meta}</span>}
      </header>
      {children}
    </section>
  );
}
