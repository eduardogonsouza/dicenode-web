import type { Icon } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { useMediaQuery } from "@/hooks/browser";
import styles from "@/styles/components.module.scss";

export interface PageTab {
  to: string;
  label: string;
  current: boolean;
  icon?: Icon;
  count?: number;
}

interface PageTabsProps {
  label: string;
  tabs: readonly PageTab[];
  variant?: "group";
}

function TabRow({ label, tabs, variant }: PageTabsProps) {
  return (
    <nav
      className={`${styles.pageTabsTabs} max-md:grid max-md:w-full max-md:min-w-0 max-md:grid-cols-2`}
      aria-label={label}
      data-variant={variant}
    >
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

function TabCabinet({ label, tabs }: PageTabsProps) {
  const [open, setOpen] = useState(false);
  const current = tabs.find((tab) => tab.current) ?? tabs[0];
  if (!current) return null;
  return (
    <>
      <CabinetTrigger
        label={current.label}
        icon={current.icon}
        count={current.count}
        hint="Trocar"
        onOpen={() => setOpen(true)}
      />
      <Cabinet open={open} onOpenChange={setOpen} title={label}>
        {tabs.map((tab) => (
          <CabinetDrawer key={tab.to} {...tab} onSelect={() => setOpen(false)} />
        ))}
      </Cabinet>
    </>
  );
}

export function PageTabs(props: PageTabsProps) {
  const narrow = useMediaQuery("(max-width: 760px)");
  return narrow && props.variant !== "group" ? <TabCabinet {...props} /> : <TabRow {...props} />;
}
