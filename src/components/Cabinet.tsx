import { IconLayoutGrid, type Icon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Dialog } from "./Dialog";
import styles from "@/styles/components.module.scss";

interface CabinetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
}

interface DrawerFrontProps {
  label: string;
  icon: Icon;
  count?: number;
}

interface CabinetDrawerProps extends DrawerFrontProps {
  current: boolean;
  onSelect: () => void;
  to?: string;
}

interface CabinetTriggerProps extends DrawerFrontProps {
  hint: string;
  onOpen: () => void;
  className?: string;
}

export function Cabinet({ open, onOpenChange, title, children }: CabinetProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className={styles.cabinetDrawers}>{children}</div>
    </Dialog>
  );
}

function DrawerFront({ label, icon: DrawerIcon, count }: DrawerFrontProps) {
  return (
    <>
      <span className={styles.cabinetPlate}>
        <DrawerIcon aria-hidden="true" />
        {label}
      </span>
      {count !== undefined && <span className={styles.cabinetCount}>{count}</span>}
    </>
  );
}

export function CabinetDrawer({ current, onSelect, to, ...front }: CabinetDrawerProps) {
  const content = (
    <>
      <DrawerFront {...front} />
      <span className={styles.cabinetHandle} aria-hidden="true" />
    </>
  );
  if (to) {
    return (
      <Link
        to={to}
        className={styles.cabinetDrawer}
        aria-current={current ? "page" : undefined}
        onClick={onSelect}
      >
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={styles.cabinetDrawer}
      aria-current={current || undefined}
      onClick={onSelect}
    >
      {content}
    </button>
  );
}

export function CabinetTrigger({ hint, onOpen, className, ...front }: CabinetTriggerProps) {
  return (
    <button
      type="button"
      className={[styles.cabinetTrigger, className].filter(Boolean).join(" ")}
      aria-haspopup="dialog"
      onClick={onOpen}
    >
      <DrawerFront {...front} />
      <span className={styles.cabinetHint}>
        {hint}
        <IconLayoutGrid aria-hidden="true" />
      </span>
    </button>
  );
}
