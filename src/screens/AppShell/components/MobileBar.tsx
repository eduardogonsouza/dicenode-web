import { IconDots } from "@tabler/icons-react";
import { Link } from "react-router";
import { BottomBar, bottomBarItemClass } from "@/components/BottomBar";
import type { NavNote } from "@/utils/shell/campaignNav";

interface MobileBarProps {
  notes: readonly NavNote[];
  current: string | null;
  onMore: () => void;
}

export function MobileBar({ notes, current, onMore }: MobileBarProps) {
  const inMore = !notes.some((note) => note.key === current);
  return (
    <BottomBar label="Principal">
      {notes.map(({ key, to, label, icon: NoteIcon }) => (
        <Link
          key={key}
          to={to}
          className={bottomBarItemClass}
          aria-current={current === key ? "page" : undefined}
        >
          <NoteIcon aria-hidden="true" />
          {label}
        </Link>
      ))}
      <button
        type="button"
        className={bottomBarItemClass}
        aria-current={inMore ? "true" : undefined}
        onClick={onMore}
      >
        <IconDots aria-hidden="true" />
        Mais
      </button>
    </BottomBar>
  );
}
