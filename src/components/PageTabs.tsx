import type { Icon } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";
import { Cabinet, CabinetDrawer, CabinetTrigger } from "@/components/Cabinet";
import { useMediaQuery } from "@/hooks/browser";

const PAGE_TABS_TABS =
  "flex flex-wrap gap-1.5 data-[variant=group]:gap-[var(--space-2)] data-[variant=group]:mb-[var(--space-1)] max-md:grid max-md:w-full max-md:min-w-0 max-md:grid-cols-2";

const PAGE_TABS_TAB = [
  "in-data-[variant=group]:min-h-11 in-data-[variant=group]:py-0 in-data-[variant=group]:px-[var(--space-5)]",
  "in-data-[variant=group]:text-[length:var(--text-lg)] in-data-[variant=group]:font-bold relative inline-flex items-center",
  "justify-center gap-1.5 min-h-9 text-center p-[0_var(--space-3)_0_14px] [font:600_var(--text-sm)/1_var(--font-sans)]",
  "no-underline text-muted bg-surface border border-solid border-line [border-radius:var(--radius-pill)]",
  "[transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "[&_svg]:w-[15px] [&_svg]:h-[15px] [&_svg]:flex-none hover:not-aria-[current=page]:text-text",
  "hover:not-aria-[current=page]:bg-hover hover:not-aria-[current=page]:border-muted",
  "[@media(hover:hover)]:[&[aria-current=page]:hover]:bg-[#b026ff40] [&[aria-current=page]:not(:hover)]:bg-brand-soft",
  "aria-[current=page]:text-text aria-[current=page]:[border-color:transparent]",
  "aria-[current=page]:[box-shadow:inset_0_0_0_1px_var(--brand)] [&[aria-current=page]_svg]:text-brand-ink focus-visible:z-1",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
].join(" ");

const PAGE_TABS_COUNT = [
  "min-w-5 ml-0.5 py-[3px] px-1.5 font-semibold text-[length:var(--text-xs)] leading-none [font-family:var(--font-sans)]",
  "tabular-nums text-center text-muted bg-raised [border-radius:var(--radius-pill)] [[aria-current=page]>&]:text-text",
  "[[aria-current=page]>&]:bg-[#00000040]",
].join(" ");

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
    <nav className={PAGE_TABS_TABS} aria-label={label} data-variant={variant}>
      {tabs.map(({ icon: TabIcon, ...tab }) => (
        <Link
          key={tab.to}
          to={tab.to}
          className={PAGE_TABS_TAB}
          aria-current={tab.current ? "page" : undefined}
        >
          {TabIcon && <TabIcon aria-hidden="true" />}
          {tab.label}
          {tab.count !== undefined && <span className={PAGE_TABS_COUNT}>{tab.count}</span>}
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
