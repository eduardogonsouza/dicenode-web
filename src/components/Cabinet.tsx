import { IconLayoutGrid, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Dialog } from "./Dialog";

const CABINET_DRAWERS = "grid grid-cols-2 gap-[var(--space-2)]";

const CABINET_PLATE = [
  "inline-flex items-center justify-center gap-2 text-center text-balance max-w-full",
  "[font:600_var(--text-md)/1.2_var(--font-sans)] [&_svg]:w-4 [&_svg]:h-4 [&_svg]:flex-none [[data-cabinet-drawer]>&]:flex-col",
  "[[data-cabinet-drawer]>&]:gap-1.5 [[data-cabinet-drawer]>&_svg]:w-5 [[data-cabinet-drawer]>&_svg]:h-5",
].join(" ");

const CABINET_COUNT = [
  "[[data-cabinet-drawer][aria-current]_&]:text-text absolute top-1.5 right-2 font-semibold text-[length:var(--text-xs)]",
  "leading-none [font-family:var(--font-sans)] tabular-nums text-muted in-data-cabinet-trigger:static",
  "in-data-cabinet-trigger:py-[3px] in-data-cabinet-trigger:px-1.5 in-data-cabinet-trigger:bg-surface",
  "in-data-cabinet-trigger:[border-radius:var(--radius-pill)]",
].join(" ");

const CABINET_DRAWER = [
  "relative text-text no-underline bg-raised border border-solid border-line-strong rounded-md cursor-pointer",
  "[transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
  "[&:hover:not([aria-current])]:bg-hover-raised [&:hover:not([aria-current])]:border-muted grid [justify-items:center]",
  "content-center gap-[var(--space-2)] min-h-16 py-[var(--space-3)] px-[var(--space-2)]",
  "[&[aria-current]:not(:hover)]:bg-brand-soft aria-[current]:text-text aria-[current]:[border-color:transparent]",
  "aria-[current]:[box-shadow:inset_0_0_0_1px_var(--brand)] [&[aria-current]_svg]:text-brand-ink",
  "[@media(hover:hover)]:[&[aria-current]:hover]:bg-[#b026ff40]",
].join(" ");

const CABINET_TRIGGER = [
  "relative text-text no-underline bg-raised border border-solid border-line-strong rounded-md cursor-pointer",
  "[transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)]",
  "focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px]",
  "[&:hover:not([aria-current])]:bg-hover-raised [&:hover:not([aria-current])]:border-muted flex items-center w-full",
  "gap-[var(--space-3)] min-h-11 p-[var(--space-2)_var(--space-3)_var(--space-2)_14px]",
].join(" ");

const CABINET_HINT =
  "inline-flex items-center gap-1.5 ml-auto [font:600_var(--text-sm)/1_var(--font-sans)] text-muted [&_svg]:w-4.5 [&_svg]:h-4.5 [&_svg]:text-brand-ink";

interface CabinetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}

interface DrawerFrontProps {
  label: string;
  icon?: Icon;
  count?: number;
  mark?: ReactNode;
}

interface CabinetDrawerProps extends DrawerFrontProps {
  current: boolean;
  onSelect: () => void;
  to?: string;
}

interface CabinetTriggerProps extends DrawerFrontProps {
  hint: string;
  onOpen: () => void;
}

export function Cabinet({ open, onOpenChange, title, children }: CabinetProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className={CABINET_DRAWERS}>{children}</div>
    </Dialog>
  );
}

function DrawerFront({ label, icon: DrawerIcon, count, mark }: DrawerFrontProps) {
  return (
    <>
      <span className={CABINET_PLATE}>
        {DrawerIcon && <DrawerIcon aria-hidden="true" />}
        <span>{label}</span>
        {mark}
      </span>
      {count !== undefined && <span className={CABINET_COUNT}>{count}</span>}
    </>
  );
}

export function CabinetDrawer({ current, onSelect, to, ...front }: CabinetDrawerProps) {
  if (!to) {
    return (
      <button
        type="button"
        data-cabinet-drawer=""
        className={CABINET_DRAWER}
        aria-current={current || undefined}
        onClick={onSelect}
      >
        <DrawerFront {...front} />
      </button>
    );
  }
  return (
    <Link
      to={to}
      data-cabinet-drawer=""
      className={CABINET_DRAWER}
      aria-current={current ? "page" : undefined}
      onClick={onSelect}
    >
      <DrawerFront {...front} />
    </Link>
  );
}

export function CabinetTrigger({ hint, onOpen, ...front }: CabinetTriggerProps) {
  return (
    <button
      type="button"
      data-cabinet-trigger=""
      className={`${CABINET_TRIGGER}`}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <DrawerFront {...front} />
      <span className={CABINET_HINT}>
        {hint}
        <IconLayoutGrid aria-hidden="true" />
      </span>
    </button>
  );
}
