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
      <div className={styles.cabinetDrawers}>{children}</div>
    </Dialog>
  );
}

function DrawerFront({ label, icon: DrawerIcon, count, mark }: DrawerFrontProps) {
  return (
    <>
      <span className={styles.cabinetPlate}>
        {DrawerIcon && <DrawerIcon aria-hidden="true" />}
        <span>{label}</span>
        {mark}
      </span>
      {count !== undefined && <span className={styles.cabinetCount}>{count}</span>}
    </>
  );
}

export function CabinetDrawer({ current, onSelect, to, ...front }: CabinetDrawerProps) {
  if (!to) {
    return (
      <button
        type="button"
        className={styles.cabinetDrawer}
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
      className={styles.cabinetDrawer}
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
      className={`${styles.cabinetTrigger}`}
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
