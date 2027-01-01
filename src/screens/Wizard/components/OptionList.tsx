import { IconCheck, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Tag } from "@/components/Tags";
import { isOnlyHere, ONLY_HERE } from "@/utils/ordem/catalog";

interface OptionListProps {
  label: string;
  columns?: boolean;
  children: ReactNode;
}

export function OptionList({ label, columns, children }: OptionListProps) {
  return (
    <ul
      className="grid grid-cols-1 gap-2.5 m-0 p-0 list-none md:data-columns:grid-cols-2 md:grid-flow-dense"
      data-columns={columns || undefined}
      aria-label={label}
    >
      {children}
    </ul>
  );
}

interface OptionCardProps {
  name: string;
  source?: string;
  detail: string;
  note?: ReactNode;
  icon: Icon;
  chosen: boolean;
  onChoose: () => void;
  children?: ReactNode;
}

export function OptionCard({
  name,
  source,
  detail,
  note,
  icon: OptionIcon,
  chosen,
  onChoose,
  children,
}: OptionCardProps) {
  const SealIcon = chosen ? IconCheck : OptionIcon;
  return (
    <li
      className="md:has-[details[open]]:col-span-full grid grid-rows-[1fr_auto] grid-cols-1 min-w-0 bg-surface border border-line-strong rounded-md [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] data-chosen:bg-brand-soft data-chosen:shadow-[inset_0_0_0_1px_var(--brand)] not-data-chosen:hover:bg-hover-raised not-data-chosen:hover:border-muted"
      data-chosen={chosen || undefined}
    >
      <button
        type="button"
        className="group flex items-center gap-3.5 w-full py-3 px-3.5 md:py-3.5 md:px-4 text-left text-text bg-transparent border-0 rounded-md cursor-pointer focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-2"
        aria-pressed={chosen}
        onClick={onChoose}
      >
        <span
          className="grid flex-none place-items-center size-11 bg-raised rounded-sm group-aria-pressed:text-on-brand group-aria-pressed:bg-brand [&_svg]:size-[22px]"
          aria-hidden="true"
        >
          <SealIcon />
        </span>
        <span className="grid gap-0.5 min-w-0">
          <span className="flex flex-wrap items-center gap-1.5 [font:700_var(--text-control)/1.35_var(--font-sans)]">
            {name}
            {isOnlyHere(source) && <Tag>{ONLY_HERE}</Tag>}
          </span>
          <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] text-muted">
            {detail}
          </span>
          {note && (
            <span className="[font:500_var(--text-sm)/1.35_var(--font-sans)] line-clamp-2">
              {note}
            </span>
          )}
        </span>
      </button>
      {chosen && children && (
        <div className="grid gap-2.5 px-3.5 pb-3.5 md:px-4 [&_p]:m-0 [&_p]:max-w-[62ch] [&_p]:[font:400_var(--text-md)/1.5_var(--font-sans)] [&_p]:whitespace-pre-line">
          {children}
        </div>
      )}
    </li>
  );
}
