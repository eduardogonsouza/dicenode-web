import { IconDots } from "@tabler/icons-react";
import { Link } from "react-router";
import type { NavNote } from "@/utils/shell/campaignNav";
import styles from "@/styles/pages.module.scss";

interface MobileBarProps {
  notes: readonly NavNote[];
  current: string | null;
  onMore: () => void;
}

export function MobileBar({ notes, current, onMore }: MobileBarProps) {
  return (
    <nav
      className={`${styles.appShellBar} max-md:fixed max-md:inset-[auto_10px_calc(10px+env(safe-area-inset-bottom))] max-md:z-6 max-md:grid max-md:grid-flow-col max-md:auto-cols-[minmax(0,1fr)] max-md:gap-0.5 max-md:p-1.5 max-md:bg-surface max-md:border max-md:border-line max-md:rounded-lg max-md:shadow-md`}
      aria-label="Principal"
    >
      {notes.map(({ key, to, label, icon: NoteIcon }) => (
        <Link
          key={key}
          to={to}
          className={`${styles.appShellBarItem} max-md:grid max-md:justify-items-center max-md:content-center max-md:gap-1 max-md:min-h-12 max-md:p-0 max-md:[font:700_10px/1_var(--font-sans)] max-md:text-muted max-md:no-underline max-md:bg-transparent max-md:border-0 max-md:rounded-md max-md:cursor-pointer max-md:[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] max-md:[&_svg]:size-5 max-md:hover:not-aria-[current=page]:text-text max-md:hover:not-aria-[current=page]:bg-hover max-md:aria-[current=page]:text-text max-md:aria-[current=page]:bg-brand-soft max-md:aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] max-md:aria-[current=page]:[&_svg]:text-brand-ink max-md:focus-visible:outline-2 max-md:focus-visible:outline-brand max-md:focus-visible:outline-offset-2`}
          aria-current={current === key ? "page" : undefined}
        >
          <NoteIcon aria-hidden="true" />
          {label}
        </Link>
      ))}
      <button
        type="button"
        className={`${styles.appShellBarItem} max-md:grid max-md:justify-items-center max-md:content-center max-md:gap-1 max-md:min-h-12 max-md:p-0 max-md:[font:700_10px/1_var(--font-sans)] max-md:text-muted max-md:no-underline max-md:bg-transparent max-md:border-0 max-md:rounded-md max-md:cursor-pointer max-md:[transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] max-md:[&_svg]:size-5 max-md:hover:not-aria-[current=page]:text-text max-md:hover:not-aria-[current=page]:bg-hover max-md:aria-[current=page]:text-text max-md:aria-[current=page]:bg-brand-soft max-md:aria-[current=page]:shadow-[inset_0_0_0_1px_var(--brand)] max-md:aria-[current=page]:[&_svg]:text-brand-ink max-md:focus-visible:outline-2 max-md:focus-visible:outline-brand max-md:focus-visible:outline-offset-2`}
        onClick={onMore}
      >
        <IconDots aria-hidden="true" />
        Mais
      </button>
    </nav>
  );
}
