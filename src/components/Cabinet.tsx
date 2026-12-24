import { IconLayoutGrid, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Dialog } from "./Dialog";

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
      <div className="grid grid-cols-2 gap-[var(--space-2)]">{children}</div>
    </Dialog>
  );
}

function DrawerFront({ label, icon: DrawerIcon, count, mark }: DrawerFrontProps) {
  return (
    <>
      <span className="inline-flex items-center justify-center gap-2 text-center text-balance max-w-full [font:600_var(--text-md)/1.2_var(--font-sans)] [&_svg]:w-4 [&_svg]:h-4 [&_svg]:flex-none [[data-cabinet-drawer]>&]:flex-col [[data-cabinet-drawer]>&]:gap-1.5 [[data-cabinet-drawer]>&_svg]:w-5 [[data-cabinet-drawer]>&_svg]:h-5">
        {DrawerIcon && <DrawerIcon aria-hidden="true" />}
        <span>{label}</span>
        {mark}
      </span>
      {count !== undefined && (
        <span className="[[data-cabinet-drawer][aria-current]_&]:text-text absolute top-1.5 right-2 font-semibold text-[length:var(--text-xs)] leading-none [font-family:var(--font-sans)] tabular-nums text-muted in-data-cabinet-trigger:static in-data-cabinet-trigger:py-[3px] in-data-cabinet-trigger:px-1.5 in-data-cabinet-trigger:bg-surface in-data-cabinet-trigger:[border-radius:var(--radius-pill)]">
          {count}
        </span>
      )}
    </>
  );
}

export function CabinetDrawer({ current, onSelect, to, ...front }: CabinetDrawerProps) {
  const drawer = {
    "data-cabinet-drawer": "",
    className:
      "relative text-text no-underline bg-raised border border-solid border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] [&:hover:not([aria-current])]:bg-hover-raised [&:hover:not([aria-current])]:border-muted grid [justify-items:center] content-center gap-[var(--space-2)] min-h-16 py-[var(--space-3)] px-[var(--space-2)] [&[aria-current]:not(:hover)]:bg-brand-soft aria-[current]:text-text aria-[current]:[border-color:transparent] aria-[current]:[box-shadow:inset_0_0_0_1px_var(--brand)] [&[aria-current]_svg]:text-brand-ink [@media(hover:hover)]:[&[aria-current]:hover]:bg-[#b026ff40]",
    onClick: onSelect,
    children: <DrawerFront {...front} />,
  };
  return to ? (
    <Link to={to} aria-current={current ? "page" : undefined} {...drawer} />
  ) : (
    <button type="button" aria-current={current || undefined} {...drawer} />
  );
}

export function CabinetTrigger({ hint, onOpen, ...front }: CabinetTriggerProps) {
  return (
    <button
      type="button"
      data-cabinet-trigger=""
      className="relative text-text no-underline bg-raised border border-solid border-line-strong rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] [&:hover:not([aria-current])]:bg-hover-raised [&:hover:not([aria-current])]:border-muted flex items-center w-full gap-[var(--space-3)] min-h-11 p-[var(--space-2)_var(--space-3)_var(--space-2)_14px]"
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <DrawerFront {...front} />
      <span className="inline-flex items-center gap-1.5 ml-auto [font:600_var(--text-sm)/1_var(--font-sans)] text-muted [&_svg]:w-4.5 [&_svg]:h-4.5 [&_svg]:text-brand-ink">
        {hint}
        <IconLayoutGrid aria-hidden="true" />
      </span>
    </button>
  );
}
