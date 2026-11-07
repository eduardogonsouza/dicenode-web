import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./AuthSheet.module.css";

interface AuthSheetProps {
  title?: string;
  lede?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}

function Brand({ asHeading }: { asHeading: boolean }) {
  const mark = (
    <>
      Dice<span>Node</span>
    </>
  );
  return asHeading ? (
    <h1 className={styles.brand}>{mark}</h1>
  ) : (
    <Link to="/" className={styles.brand}>
      {mark}
    </Link>
  );
}

export function AuthSheet({ title, lede, wide = false, children }: AuthSheetProps) {
  return (
    <main className={styles.desk}>
      <article className={styles.sheet} data-wide={wide || undefined}>
        <header className={styles.header}>
          <Brand asHeading={title === undefined} />
          {title && <h1 className={styles.title}>{title}</h1>}
          {lede && <div className={styles.lede}>{lede}</div>}
        </header>
        <div className={styles.perforation} aria-hidden="true" />
        <div className={styles.body}>{children}</div>
      </article>
    </main>
  );
}
