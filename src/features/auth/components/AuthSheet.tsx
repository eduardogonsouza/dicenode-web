import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import { Perforation } from "@/components/Perforation";
import styles from "../auth.module.scss";
import { PageTitle } from "@/components/PageTitle";

interface AuthSheetProps {
  title: string;
  children: ReactNode;
}

export function AuthSheet({ title, children }: AuthSheetProps) {
  return (
    <main className={styles.authSheetDesk}>
      <PageTitle title={title} />
      <article className={styles.authSheetSheet}>
        <header className={styles.authSheetHeader}>
          <Link to="/" className={styles.authSheetBrand} aria-label="DiceNode, página inicial">
            <Logo tone="paper" />
          </Link>
          <h1 className={styles.authSheetTitle}>{title}</h1>
        </header>
        <Perforation />
        <div className={styles.authSheetBody}>{children}</div>
      </article>
    </main>
  );
}
