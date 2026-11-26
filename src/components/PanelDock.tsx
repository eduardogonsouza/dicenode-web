import {
  IconBox,
  IconChevronsLeft,
  IconChevronsRight,
  IconClockHour4,
  IconDeviceTv,
  IconDice5,
  IconListNumbers,
  IconMap,
  IconMusic,
  IconStack2,
  type TablerIcon,
} from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/react/sortable";
import type { ReactNode } from "react";
import { IconForge } from "@/screens/Players/components/IconForge";
import { PointerSortableArea } from "@/components/SortableArea";
import {
  localArrangement,
  moveWithin,
  setDockLabels,
  useDockLabels,
} from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";
import styles from "@/styles/tabletop.module.scss";

export const PANELS = {
  library: { label: "Biblioteca", icon: IconBox },
  scene: { label: "Cena", icon: IconMap },
  layers: { label: "Camadas", icon: IconStack2 },
  initiative: { label: "Ordem de ação", icon: IconListNumbers },
  clocks: { label: "Relógios e recursos", icon: IconClockHour4 },
  dice: { label: "Dados", icon: IconDice5 },
  audio: { label: "Áudio", icon: IconMusic },
  monitor: { label: "Jogadores veem", icon: IconDeviceTv },
  forge: { label: "Forja", icon: IconForge },
} as const satisfies Record<DockPanelId, { label: string; icon: TablerIcon }>;

export const dockArrangement = localArrangement<DockPanelId>(
  "dicenode-dock",
  Object.keys(PANELS) as DockPanelId[],
  [],
);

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

interface DockEarProps {
  entry: DockEntry;
  index: number;
  open: boolean;
  onToggle: (panel: DockPanelId) => void;
}

function panelId(panel: DockPanelId) {
  return `painel-${panel}`;
}

function DockEar({ entry: { id, label, icon: Icon }, index, open, onToggle }: DockEarProps) {
  const { ref, isDragging } = useSortable({ id, index });
  return (
    <button
      ref={ref}
      type="button"
      className={styles.panelDockEar}
      aria-expanded={open}
      aria-controls={open ? panelId(id) : undefined}
      data-dragging={isDragging || undefined}
      onClick={() => onToggle(id)}
    >
      <Icon aria-hidden="true" stroke={1.6} />
      <span className={styles.panelDockLabel}>{label}</span>
    </button>
  );
}

export function PanelDock({ entries, isOpen, onToggle }: PanelDockProps) {
  const arrangement = dockArrangement.useArrangement();
  const ordered = arrangement.order.flatMap((id) => entries.filter((entry) => entry.id === id));
  const ears = ordered.filter(({ id }) => isOpen(id) || !arrangement.hidden.includes(id));
  const earIds = ears.map(({ id }) => id);
  const labels = useDockLabels();
  const LabelsIcon = labels ? IconChevronsRight : IconChevronsLeft;
  return (
    <>
      <nav className={styles.panelDockTray} aria-label="Painéis">
        <PointerSortableArea
          onMove={(from, to) =>
            dockArrangement.setArrangement({
              ...arrangement,
              order: moveWithin(arrangement.order, earIds, from, to),
            })
          }
        >
          {ears.map((entry, index) => (
            <DockEar
              key={entry.id}
              entry={entry}
              index={index}
              open={isOpen(entry.id)}
              onToggle={onToggle}
            />
          ))}
        </PointerSortableArea>
        <span className={styles.panelDockRule} aria-hidden="true" data-labels-toggle />
        <button
          type="button"
          className={styles.panelDockEar}
          data-labels-toggle
          onClick={() => setDockLabels(!labels)}
        >
          <LabelsIcon aria-hidden="true" stroke={1.6} />
          <span className={styles.panelDockLabel}>
            {labels ? "Recolher nomes" : "Mostrar nomes"}
          </span>
        </button>
      </nav>
      <div className={styles.panelDockColumn}>
        {ordered
          .filter(({ id }) => isOpen(id))
          .map(({ id, content }) => (
            <div key={id} id={panelId(id)} className={styles.panelDockPanel} data-stage-cover>
              {content}
            </div>
          ))}
      </div>
    </>
  );
}
