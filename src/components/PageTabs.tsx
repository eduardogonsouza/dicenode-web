import type { Icon } from "@tabler/icons-react";
import { Link } from "react-router";
import styles from "@/styles/components.module.scss";

interface PageTab {
  to: string;
  label: string;
  current: boolean;
  icon?: Icon;
  count?: number;
}

export function PageTabs({ label, tabs }: { label: string; tabs: readonly PageTab[] }) {
  return (
    <nav className={styles.pageTabsTabs} aria-label={label}>
      {tabs.map(({ icon: TabIcon, ...tab }) => (
        <Link
          key={tab.to}
          to={tab.to}
          className={styles.pageTabsTab}
          aria-current={tab.current ? "page" : undefined}
        >
          {TabIcon && <TabIcon aria-hidden="true" />}
          {tab.label}
          {tab.count !== undefined && <span className={styles.pageTabsCount}>{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
