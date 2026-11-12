import { Link } from "react-router";
import styles from "./components.module.scss";

interface PageTab {
  to: string;
  label: string;
  current: boolean;
  count?: number;
}

export function PageTabs({ label, tabs }: { label: string; tabs: readonly PageTab[] }) {
  return (
    <nav className={styles.pageTabsTabs} aria-label={label}>
      {tabs.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          className={styles.pageTabsTab}
          aria-current={tab.current ? "page" : undefined}
        >
          {tab.label}
          {tab.count !== undefined && <span className={styles.pageTabsCount}>{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
