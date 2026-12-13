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
import { useEffect, useRef, type ReactNode } from "react";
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
      className={`${styles.panelDockEar} md:in-data-dock-labels:flex md:in-data-dock-labels:justify-start md:in-data-dock-labels:gap-2.5 md:in-data-dock-labels:w-[var(--dnd-width,auto)] md:in-data-dock-labels:pl-2.5 md:in-data-dock-labels:pr-3.5 max-md:size-[34px] pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
      aria-expanded={open}
      aria-controls={open ? panelId(id) : undefined}
      data-dragging={isDragging || undefined}
      onClick={() => onToggle(id)}
    >
      <Icon aria-hidden="true" stroke={1.6} />
      <span
        className={`${styles.panelDockLabel} md:in-data-dock-labels:static md:in-data-dock-labels:w-auto md:in-data-dock-labels:h-auto md:in-data-dock-labels:overflow-hidden md:in-data-dock-labels:[clip-path:none] md:in-data-dock-labels:whitespace-nowrap md:in-data-dock-labels:text-ellipsis md:in-data-dock-labels:[font:600_12px/1_var(--font-sans)]`}
      >
        {label}
      </span>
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
  const openKey = ordered
    .filter(({ id }) => isOpen(id))
    .map(({ id }) => id)
    .join(" ");
  const previousOpenKey = useRef(openKey);

  useEffect(() => {
    const before = previousOpenKey.current.split(" ");
    previousOpenKey.current = openKey;
    const opened = openKey.split(" ").find((id) => id && !before.includes(id));
    if (opened) document.getElementById(`painel-${opened}`)?.scrollIntoView({ block: "nearest" });
  }, [openKey]);

  return (
    <>
      <nav
        className={`${styles.panelDockTray} md:in-data-dock-labels:w-[var(--tray-width)] md:in-data-dock-labels:items-stretch max-md:top-[calc(var(--bar)+44px)] max-md:gap-1 max-md:p-1 max-lg:[&_[data-labels-toggle]]:hidden`}
        aria-label="Painéis"
      >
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
          className={`${styles.panelDockEar} md:in-data-dock-labels:flex md:in-data-dock-labels:justify-start md:in-data-dock-labels:gap-2.5 md:in-data-dock-labels:w-[var(--dnd-width,auto)] md:in-data-dock-labels:pl-2.5 md:in-data-dock-labels:pr-3.5 max-md:size-[34px] pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-8px] pointer-coarse:after:content-['']`}
          data-labels-toggle
          onClick={() => setDockLabels(!labels)}
        >
          <LabelsIcon aria-hidden="true" stroke={1.6} />
          <span
            className={`${styles.panelDockLabel} md:in-data-dock-labels:static md:in-data-dock-labels:w-auto md:in-data-dock-labels:h-auto md:in-data-dock-labels:overflow-hidden md:in-data-dock-labels:[clip-path:none] md:in-data-dock-labels:whitespace-nowrap md:in-data-dock-labels:text-ellipsis md:in-data-dock-labels:[font:600_12px/1_var(--font-sans)]`}
          >
            {labels ? "Recolher nomes" : "Mostrar nomes"}
          </span>
        </button>
      </nav>
      <div
        className={`${styles.panelDockColumn} max-md:top-[calc(var(--bar)+44px)] max-md:bottom-[calc(var(--edge)+64px)] max-md:in-data-blocked:hidden`}
      >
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
