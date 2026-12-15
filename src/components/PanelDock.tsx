import {
  IconBox,
  IconChevronsLeft,
  IconChevronsRight,
  IconClockHour4,
  IconDeviceTv,
  IconDice5,
  IconLayoutSidebarRight,
  IconListNumbers,
  IconMap,
  IconMusic,
  IconStack2,
  IconX,
  type TablerIcon,
} from "@tabler/icons-react";
import { Menu } from "@base-ui/react/menu";
import { useSortable } from "@dnd-kit/react/sortable";
import { buttonClass } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { MenuGroupLabel, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { Fragment, useEffect, useRef, type ReactNode } from "react";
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

type PanelGroup = "prep" | "session";

export const PANELS = {
  library: { label: "Biblioteca", icon: IconBox, group: "prep" },
  scene: { label: "Cena", icon: IconMap, group: "prep" },
  layers: { label: "Camadas", icon: IconStack2, group: "prep" },
  initiative: { label: "Ordem de ação", icon: IconListNumbers, group: "session" },
  clocks: { label: "Relógios e recursos", icon: IconClockHour4, group: "session" },
  dice: { label: "Dados", icon: IconDice5, group: "session" },
  audio: { label: "Áudio", icon: IconMusic, group: "session" },
  monitor: { label: "Jogadores veem", icon: IconDeviceTv, group: "session" },
  forge: { label: "Forja", icon: IconForge, group: "session" },
} as const satisfies Record<DockPanelId, { label: string; icon: TablerIcon; group: PanelGroup }>;

const PANEL_GROUPS: readonly { id: PanelGroup; label: string }[] = [
  { id: "prep", label: "Preparação" },
  { id: "session", label: "Sessão" },
];

function groupSplitIndex(entries: readonly DockEntry[]): number {
  let seenSession = false;
  let boundary = -1;
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!entry) continue;
    const isSession = PANELS[entry.id].group === "session";
    if (isSession && !seenSession) {
      seenSession = true;
      boundary = index;
    } else if (!isSession && seenSession) {
      return -1;
    }
  }
  return boundary > 0 ? boundary : -1;
}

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

const DOCK_EAR_CLASS = `${styles.panelDockEar} not-in-data-compact:in-data-dock-labels:flex not-in-data-compact:in-data-dock-labels:justify-start not-in-data-compact:in-data-dock-labels:gap-2.5 not-in-data-compact:in-data-dock-labels:w-[var(--dnd-width,auto)] not-in-data-compact:in-data-dock-labels:pl-2.5 not-in-data-compact:in-data-dock-labels:pr-3.5 pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:inset-[-2px] pointer-coarse:after:content-['']`;

const DOCK_LABEL_CLASS = `${styles.panelDockLabel} not-in-data-compact:in-data-dock-labels:static not-in-data-compact:in-data-dock-labels:w-auto not-in-data-compact:in-data-dock-labels:h-auto not-in-data-compact:in-data-dock-labels:overflow-hidden not-in-data-compact:in-data-dock-labels:[clip-path:none] not-in-data-compact:in-data-dock-labels:whitespace-nowrap not-in-data-compact:in-data-dock-labels:text-ellipsis not-in-data-compact:in-data-dock-labels:[font:600_12px/1_var(--font-sans)]`;

function panelId(panel: DockPanelId) {
  return `painel-${panel}`;
}

function DockEar({ entry: { id, label, icon: Icon }, index, open, onToggle }: DockEarProps) {
  const { ref, isDragging } = useSortable({ id, index });
  return (
    <button
      ref={ref}
      type="button"
      className={DOCK_EAR_CLASS}
      aria-expanded={open}
      aria-controls={open ? panelId(id) : undefined}
      data-dragging={isDragging || undefined}
      onClick={() => onToggle(id)}
    >
      <Icon aria-hidden="true" stroke={1.6} />
      <span className={DOCK_LABEL_CLASS}>{label}</span>
    </button>
  );
}

function CompactPanels({ entries, isOpen, onToggle }: PanelDockProps) {
  const sections = PANEL_GROUPS.map((group) => ({
    ...group,
    items: entries.filter(({ id }) => PANELS[id].group === group.id),
  })).filter(({ items }) => items.length > 0);

  return (
    <Menu.Root>
      <Menu.Trigger className={buttonClass("secondary")}>
        <IconLayoutSidebarRight aria-hidden="true" />
        Painéis
      </Menu.Trigger>
      <MenuPopup>
        {sections.map((section, index) => (
          <Menu.Group key={section.id}>
            {index > 0 && <MenuSeparator />}
            <MenuGroupLabel>{section.label}</MenuGroupLabel>
            {section.items.map(({ id, label, icon: Icon }) => (
              <MenuItem key={id} onClick={() => onToggle(id)}>
                <Icon aria-hidden="true" stroke={1.6} />
                {isOpen(id) ? `Fechar ${label}` : label}
              </MenuItem>
            ))}
          </Menu.Group>
        ))}
      </MenuPopup>
    </Menu.Root>
  );
}

export function PanelDock({ entries, isOpen, onToggle }: PanelDockProps) {
  const arrangement = dockArrangement.useArrangement();
  const ordered = arrangement.order.flatMap((id) => entries.filter((entry) => entry.id === id));
  const ears = ordered.filter(({ id }) => isOpen(id) || !arrangement.hidden.includes(id));
  const earIds = ears.map(({ id }) => id);
  const splitAt = groupSplitIndex(ears);
  const labels = useDockLabels();
  const compact = useCompactLayout();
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
        className={`${styles.panelDockTray} not-in-data-compact:in-data-dock-labels:w-[var(--tray-width)] not-in-data-compact:in-data-dock-labels:items-stretch in-data-compact:top-[calc(var(--bar)+8px)] in-data-compact:p-0 in-data-compact:border-0 in-data-compact:bg-transparent in-data-compact:shadow-none max-lg:[&_[data-labels-toggle]]:hidden`}
        aria-label="Painéis"
      >
        {compact ? (
          <CompactPanels entries={ears} isOpen={isOpen} onToggle={onToggle} />
        ) : (
          <>
            <PointerSortableArea
              onMove={(from, to) =>
                dockArrangement.setArrangement({
                  ...arrangement,
                  order: moveWithin(arrangement.order, earIds, from, to),
                })
              }
            >
              {ears.map((entry, index) => (
                <Fragment key={entry.id}>
                  {splitAt > 0 && index === 0 && (
                    <span
                      className={`${styles.panelDockGroup} not-in-data-compact:in-data-dock-labels:block`}
                      aria-hidden="true"
                    >
                      Preparação
                    </span>
                  )}
                  {splitAt === index && (
                    <>
                      <span className={styles.panelDockRule} aria-hidden="true" />
                      <span
                        className={`${styles.panelDockGroup} not-in-data-compact:in-data-dock-labels:block`}
                        aria-hidden="true"
                      >
                        Sessão
                      </span>
                    </>
                  )}
                  <DockEar
                    entry={entry}
                    index={index}
                    open={isOpen(entry.id)}
                    onToggle={onToggle}
                  />
                </Fragment>
              ))}
            </PointerSortableArea>
            <span className={styles.panelDockRule} aria-hidden="true" data-labels-toggle />
            <button
              type="button"
              className={DOCK_EAR_CLASS}
              aria-label={labels ? "Recolher nomes dos painéis" : "Mostrar nomes dos painéis"}
              data-labels-toggle
              onClick={() => setDockLabels(!labels)}
            >
              <LabelsIcon aria-hidden="true" stroke={1.6} />
              <span className={DOCK_LABEL_CLASS} aria-hidden="true">
                {labels ? "Recolher painéis" : "Mostrar painéis"}
              </span>
            </button>
          </>
        )}
      </nav>
      <div
        className={`${styles.panelDockColumn} in-data-compact:top-[calc(var(--bar)+var(--control-height,40px)+16px)] in-data-compact:right-(--edge) in-data-compact:bottom-[calc(var(--edge)+76px)] in-data-compact:in-data-blocked:hidden`}
      >
        {ordered
          .filter(({ id }) => isOpen(id))
          .map(({ id, label, content }) => (
            <div
              key={id}
              id={panelId(id)}
              className={`${styles.panelDockPanel} relative in-data-compact:[&>section>header]:pr-12`}
              data-stage-cover
            >
              {compact && (
                <IconButton
                  label={`Fechar ${label}`}
                  className="absolute top-1 right-1 z-1"
                  onClick={() => onToggle(id)}
                >
                  <IconX aria-hidden="true" />
                </IconButton>
              )}
              {content}
            </div>
          ))}
      </div>
    </>
  );
}
