import { IconChevronsLeft, IconChevronsRight, type TablerIcon } from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/react/sortable";
import type { ReactNode, Ref } from "react";
import { Tooltip } from "@/components/Tooltip";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";

type TraySide = "left" | "right";

const TRAY_CLASS = [
  "absolute z-3 top-[calc(var(--bar)+var(--edge))] flex flex-col items-center gap-1.5 p-1.5",
  "max-h-[calc(100%-var(--bar)-var(--edge)*2)] overflow-y-auto [scrollbar-width:none]",
  "bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] border border-line rounded-lg shadow-md",
  "data-named:items-stretch max-lg:[&_[data-labels-toggle]]:hidden",
  "data-bottom:top-auto data-bottom:inset-x-0 data-bottom:bottom-0 data-bottom:flex-row",
  "data-bottom:justify-between data-bottom:gap-0.5 data-bottom:max-h-none data-bottom:overflow-visible",
  "data-bottom:p-[6px_6px_calc(6px+env(safe-area-inset-bottom))] data-bottom:bg-surface",
  "data-bottom:border-x-0 data-bottom:border-b-0 data-bottom:rounded-none data-bottom:shadow-none",
].join(" ");

export const TRAY_BUTTON_CLASS = [
  "relative grid flex-none place-items-center size-11 p-0 cursor-pointer",
  "text-muted bg-raised border border-line-strong rounded-sm",
  "transition-colors duration-(--duration-state) ease-(--ease-out) [&_svg]:size-5 [&_svg]:flex-none",
  "not-in-data-bottom:hover:not-aria-pressed:not-aria-expanded:text-text",
  "not-in-data-bottom:hover:not-aria-pressed:not-aria-expanded:bg-hover-raised",
  "not-in-data-bottom:hover:not-aria-pressed:not-aria-expanded:border-muted",
  "data-popup-open:not-aria-expanded:text-text",
  "aria-pressed:text-brand-ink aria-pressed:not-hover:bg-brand-soft aria-pressed:border-brand aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] aria-pressed:hover:bg-[#b026ff40]",
  "aria-expanded:text-brand-ink aria-expanded:not-hover:bg-brand-soft aria-expanded:border-brand aria-expanded:shadow-[inset_0_0_0_1px_var(--brand)] aria-expanded:hover:bg-[#b026ff40]",
  "data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:shadow-lg",
  "in-data-named:flex in-data-named:justify-start in-data-named:gap-2.5 in-data-named:min-w-0",
  "in-data-named:w-[var(--dnd-width,auto)] in-data-named:pl-3 in-data-named:pr-3.5",
  "in-data-bottom:flex-[1_1_0] in-data-bottom:content-center in-data-bottom:gap-0.5",
  "in-data-bottom:w-auto in-data-bottom:min-w-0 in-data-bottom:h-14 in-data-bottom:px-1 in-data-bottom:rounded-md",
  "in-data-bottom:not-aria-pressed:not-data-popup-open:bg-transparent",
  "in-data-bottom:not-aria-pressed:not-data-popup-open:border-transparent",
  "pointer-coarse:after:absolute pointer-coarse:after:inset-[-2px] pointer-coarse:after:content-['']",
].join(" ");

const NAME_CLASS = [
  "sr-only",
  "in-data-named:static in-data-named:size-auto in-data-named:m-0 in-data-named:min-w-0",
  "in-data-named:[clip-path:none] in-data-named:[clip:auto] in-data-named:text-ellipsis",
  "in-data-named:[font:600_var(--text-xs)/1.2_var(--font-sans)]",
  "in-data-bottom:static in-data-bottom:block in-data-bottom:size-auto in-data-bottom:max-w-full",
  "in-data-bottom:m-0 in-data-bottom:[clip-path:none] in-data-bottom:[clip:auto] in-data-bottom:text-ellipsis",
  "in-data-bottom:text-center in-data-bottom:[font:600_var(--text-micro)/1.15_var(--font-sans)]",
].join(" ");

const RULE_CLASS =
  "flex-none self-center w-3/5 h-px bg-line in-data-bottom:w-px in-data-bottom:h-3/5";

const GROUP_CLASS =
  "hidden px-1.5 pt-0.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted in-data-named:block";

interface SideTrayProps {
  label: string;
  namesOf: string;
  side: TraySide;
  named: boolean;
  onNamedChange: (named: boolean) => void;
  bottomWhenCompact?: boolean;
  className?: string;
  children: ReactNode;
}

interface TrayButtonProps {
  side: TraySide;
  icon: TablerIcon;
  label: string;
  name?: string;
  tooltip?: ReactNode;
  pressed?: boolean;
  expanded?: boolean;
  controls?: string;
  shortcuts?: string;
  onClick: () => void;
  ref?: Ref<HTMLButtonElement>;
  dragging?: boolean;
}

function tooltipSide(side: TraySide) {
  return side === "left" ? "right" : "left";
}

export function TrayName({ children }: { children: ReactNode }) {
  return (
    <span className={NAME_CLASS} aria-hidden="true">
      {children}
    </span>
  );
}

export function TrayRule({ toggle }: { toggle?: boolean }) {
  return (
    <span className={RULE_CLASS} data-labels-toggle={toggle || undefined} aria-hidden="true" />
  );
}

export function TrayGroup({ children }: { children: ReactNode }) {
  return (
    <span className={GROUP_CLASS} aria-hidden="true">
      {children}
    </span>
  );
}

export function TrayButton({
  side,
  icon: Icon,
  label,
  name = label,
  tooltip = label,
  pressed,
  expanded,
  controls,
  shortcuts,
  onClick,
  ref,
  dragging,
}: TrayButtonProps) {
  return (
    <Tooltip side={tooltipSide(side)} label={tooltip}>
      <button
        ref={ref}
        type="button"
        className={TRAY_BUTTON_CLASS}
        aria-label={label}
        aria-pressed={pressed}
        aria-expanded={expanded}
        aria-controls={controls}
        aria-keyshortcuts={shortcuts}
        data-dragging={dragging || undefined}
        onClick={onClick}
      >
        <Icon aria-hidden="true" stroke={1.6} />
        <TrayName>{name}</TrayName>
      </button>
    </Tooltip>
  );
}

export function SortableTrayButton({
  sortId,
  index,
  ...props
}: TrayButtonProps & { sortId: string; index: number }) {
  const { ref, isDragging } = useSortable({ id: sortId, index });
  return <TrayButton {...props} ref={ref} dragging={isDragging} />;
}

export function SideTray({
  label,
  namesOf,
  side,
  named,
  onNamedChange,
  bottomWhenCompact,
  className = "",
  children,
}: SideTrayProps) {
  const bottom = useCompactLayout() && bottomWhenCompact;
  const toggleLabel = `${named ? "Esconder" : "Mostrar"} nomes ${namesOf}`;
  const Toggle = named === (side === "left") ? IconChevronsLeft : IconChevronsRight;
  return (
    <nav
      className={`${TRAY_CLASS} ${side === "left" ? "left-(--edge)" : "right-(--edge)"} ${className}`}
      aria-label={label}
      data-named={named || undefined}
      data-bottom={bottom || undefined}
      data-stage-cover={bottom ? undefined : ""}
    >
      {children}
      <TrayRule toggle />
      <Tooltip side={tooltipSide(side)} label={toggleLabel}>
        <button
          type="button"
          className={TRAY_BUTTON_CLASS}
          aria-label={toggleLabel}
          data-labels-toggle
          onClick={() => onNamedChange(!named)}
        >
          <Toggle aria-hidden="true" stroke={1.6} />
          <TrayName>Esconder nomes</TrayName>
        </button>
      </Tooltip>
    </nav>
  );
}
