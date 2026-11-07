import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import { Perforation } from "@/components/Perforation";
import styles from "./AuthSheet.module.css";

interface AuthSheetProps {
  title: string;
  children: ReactNode;
}

export function AuthSheet({ title, children }: AuthSheetProps) {
  return (
    <main className={styles.desk}>
      <article className={styles.sheet}>
        <header className={styles.header}>
          <Link to="/" className={styles.brand} aria-label="DiceNode, página inicial">
            <Logo tone="paper" />
          </Link>
          <h1 className={styles.title}>{title}</h1>
        </header>
        <Perforation />
        <div className={styles.body}>{children}</div>
      </article>
    </main>
  );
}
