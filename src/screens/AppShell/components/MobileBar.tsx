import { IconDots } from "@tabler/icons-react";
import { Link } from "react-router";
import { BottomBar, BottomBarItem } from "@/components/BottomBar";
import type { NavNote } from "@/utils/shell/campaignNav";
import { TABLE_KEY } from "@/utils/shell/mobileNav";

interface MobileBarProps {
  notes: readonly NavNote[];
  current: string | null;
  onAir: boolean;
  onMore: () => void;
}

export function MobileBar({ notes, current, onAir, onMore }: MobileBarProps) {
  const inMore = !notes.some((note) => note.key === current);
  return (
    <BottomBar label="Principal">
      {notes.map(({ key, to, label, icon: NoteIcon }) => (
        <BottomBarItem
          as={Link}
          key={key}
          to={to}
          data-live={(onAir && key === TABLE_KEY) || undefined}
          aria-current={current === key ? "page" : undefined}
        >
          <NoteIcon aria-hidden="true" />
          {label}
        </BottomBarItem>
      ))}
      <BottomBarItem type="button" aria-current={inMore ? "true" : undefined} onClick={onMore}>
        <IconDots aria-hidden="true" />
        Mais
      </BottomBarItem>
    </BottomBar>
  );
}
