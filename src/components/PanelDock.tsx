import type { TablerIcon } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Tooltip } from "@/components/Tooltip";
import type { DockPanelId } from "@/types/editor";
import styles from "@/styles/tabletop.module.scss";

export interface DockEntry {
  id: DockPanelId;
  label: string;
  icon: TablerIcon;
  content: ReactNode;
}

interface PanelDockProps {
  entries: DockEntry[];
  isOpen: (panel: DockPanelId) => boolean;
  onToggle: (panel: DockPanelId) => void;
}

function panelId(panel: DockPanelId) {
  return `painel-${panel}`;
}

export function PanelDock({ entries, isOpen, onToggle }: PanelDockProps) {
  return (
    <>
      <nav className={styles.panelDockTray} aria-label="Painéis">
        {entries.map(({ id, label, icon: Icon }) => (
          <Tooltip key={id} side="left" label={label}>
            <button
              type="button"
              className={styles.panelDockEar}
              aria-label={label}
              aria-expanded={isOpen(id)}
              aria-controls={isOpen(id) ? panelId(id) : undefined}
              onClick={() => onToggle(id)}
            >
              <Icon aria-hidden="true" stroke={1.6} />
            </button>
          </Tooltip>
        ))}
      </nav>
      <div className={styles.panelDockColumn}>
        {entries
          .filter(({ id }) => isOpen(id))
          .map(({ id, content }) => (
            <div key={id} id={panelId(id)} className={styles.panelDockPanel}>
              {content}
            </div>
          ))}
      </div>
    </>
  );
}
