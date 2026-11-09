import type { LucideIcon } from "lucide-react";
import { useId, type ReactNode } from "react";
import styles from "./DockPanel.module.css";

interface DockPanelProps {
  label: string;
  icon: LucideIcon;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function DockPanel({ label, icon: Icon, open, onToggle, children }: DockPanelProps) {
  const bodyId = useId();
  return (
    <div className={styles.panel} data-open={open || undefined}>
      <button
        type="button"
        className={styles.ear}
        aria-expanded={open}
        aria-controls={bodyId}
        title={open ? `Recolher ${label.toLowerCase()}` : `Abrir ${label.toLowerCase()}`}
        onClick={onToggle}
      >
        <Icon aria-hidden="true" strokeWidth={1.8} />
        <span className={styles.label}>{label}</span>
      </button>
      <div id={bodyId} className={styles.body} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
