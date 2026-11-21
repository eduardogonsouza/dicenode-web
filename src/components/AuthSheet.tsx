import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import { Perforation } from "@/screens/Landing/components/Perforation";
import styles from "@/styles/auth.module.scss";
import { PageTitle } from "@/components/PageHeader";

interface AuthSheetProps {
  title: string;
  children: ReactNode;
  wide?: boolean;
  brand?: boolean;
}

export function AuthSheet({ title, children, wide = false, brand = true }: AuthSheetProps) {
  return (
    <main className={styles.authSheetDesk}>
      <PageTitle title={title} />
      <article className={styles.authSheetSheet} data-wide={wide || undefined}>
        <header className={styles.authSheetHeader}>
          {brand && (
            <Link to="/" className={styles.authSheetBrand} aria-label="DiceNode, página inicial">
              <Logo tone="paper" />
            </Link>
          )}
          <h1 className={styles.authSheetTitle}>{title}</h1>
        </header>
        <Perforation />
        <div className={styles.authSheetBody}>{children}</div>
      </article>
    </main>
  );
}
