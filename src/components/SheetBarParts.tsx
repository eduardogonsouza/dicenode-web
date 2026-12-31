import type { Icon } from "@tabler/icons-react";
import { isCritical } from "@/utils/systems/blockSheet";
import { BottomBar, BottomBarItem } from "@/components/BottomBar";

interface SectionBarProps<T extends string> {
  items: readonly { value: T; label: string; icon: Icon }[];
  section: T;
  onPick: (section: T) => void;
}

export function SectionBar<T extends string>({ items, section, onPick }: SectionBarProps<T>) {
  return (
    <BottomBar label="Partes da ficha">
      {items.map(({ value, label, icon: PartIcon }) => (
        <BottomBarItem
          key={value}
          type="button"
          aria-current={value === section || undefined}
          onClick={() => onPick(value)}
        >
          <PartIcon aria-hidden="true" />
          {label}
        </BottomBarItem>
      ))}
    </BottomBar>
  );
}

interface StripPoint {
  id: string;
  label: string;
  name?: string;
  current: number;
  max: number | null;
}

export function PointsStrip({ points }: { points: readonly StripPoint[] }) {
  if (points.length === 0) return null;
  return (
    <div
      className="fixed inset-x-0 bottom-(--bottom-bar) z-6 flex items-center justify-center gap-5 px-3 h-(--vital-strip) bg-raised border-t border-line print:hidden"
      role="group"
      aria-label="Vitais agora"
    >
      {points.map(({ id, label, name, current, max }) => (
        <span
          key={id}
          className="inline-flex min-w-0 items-baseline gap-1.5 text-text [&_abbr]:truncate [&_b]:flex-none data-low:text-danger [&_abbr]:no-underline [&_abbr]:[font:600_var(--text-xs)/1_var(--font-sans)] not-data-low:[&_abbr]:text-muted [&_b]:[font-family:var(--font-stencil)] [&_b]:text-[length:var(--text-touch)] [&_b]:font-normal [&_b]:leading-none [&_b]:tabular-nums"
          data-low={isCritical(id, current, max) || undefined}
        >
          <abbr title={name}>{label}</abbr>
          <b>
            {current}/{max ?? "—"}
          </b>
        </span>
      ))}
    </div>
  );
}
