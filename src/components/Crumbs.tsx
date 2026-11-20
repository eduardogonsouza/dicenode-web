import { Link } from "react-router";
import styles from "@/styles/pages.module.scss";

export interface Crumb {
  label: string;
  to?: string;
}

interface CrumbsProps {
  items: readonly Crumb[];
  className?: string;
  currentAs?: "span" | "h1";
}

export function Crumbs({ items, className, currentAs: Current = "span" }: CrumbsProps) {
  const lastIndex = items.length - 1;
  return (
    <nav aria-label="Você está em" className={className}>
      <ol className={styles.crumbs}>
        {items.map(({ label, to }, index) => (
          <li key={`${index}-${label}`}>
            {index === lastIndex ? (
              <Current aria-current="page">{label}</Current>
            ) : to ? (
              <Link to={to}>{label}</Link>
            ) : (
              label
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
