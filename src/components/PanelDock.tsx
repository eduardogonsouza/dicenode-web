import {
  IconBox,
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
import { buttonClass } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { MenuGroupLabel, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { IconForge } from "@/screens/Players/components/IconForge";
import { PointerSortableArea } from "@/components/SortableArea";
import { SideTray, SortableTrayButton, TrayGroup, TrayRule } from "@/components/SideTray";
import { localArrangement, moveWithin, setDockLabels } from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";

type PanelGroup = "prep" | "session";

const COLUMN = [
  "absolute z-3 top-[calc(var(--bar)+var(--edge))] right-(--tray-space) bottom-(--edge) flex flex-col gap-2.5",
  "w-(--dock-card-width) overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:none] pointer-events-none",
  "in-data-compact:top-[calc(var(--bar)+var(--control-height,40px)+16px)] in-data-compact:right-(--edge)",
  "in-data-compact:bottom-[calc(var(--edge)+76px)] in-data-compact:in-data-blocked:hidden",
].join(" ");

const PANEL = [
  "relative flex-none min-w-0 max-w-full [overflow-wrap:anywhere] pointer-events-auto *:min-w-0",
  "[&_p]:text-[length:var(--text-md)] in-data-compact:[&>section>header]:pr-12",
  "[&_[data-text-button]]:max-w-full [&_[data-text-button]]:h-auto [&_[data-text-button]]:whitespace-normal",
  "[&_[data-text-button]]:text-balance [&_[data-text-button]]:leading-[1.25] [&_[data-text-button]]:py-2",
].join(" ");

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

function panelId(panel: DockPanelId) {
  return `painel-${panel}`;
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

export function PanelDock({
  entries,
  named,
  isOpen,
  onToggle,
}: PanelDockProps & { named: boolean }) {
  const arrangement = dockArrangement.useArrangement();
  const ordered = arrangement.order.flatMap((id) => entries.filter((entry) => entry.id === id));
  const ears = ordered.filter(({ id }) => isOpen(id) || !arrangement.hidden.includes(id));
  const earIds = ears.map(({ id }) => id);
  const splitAt = groupSplitIndex(ears);
  const compact = useCompactLayout();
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
      <SideTray
        label="Painéis"
        namesOf="dos painéis"
        side="right"
        named={named}
        onNamedChange={setDockLabels}
        className={`${named ? "w-[var(--tray-width)]" : ""} in-data-compact:top-[calc(var(--bar)+8px)] in-data-compact:p-0 in-data-compact:border-0 in-data-compact:bg-transparent in-data-compact:shadow-none`}
      >
        {compact ? (
          <CompactPanels entries={ears} isOpen={isOpen} onToggle={onToggle} />
        ) : (
          <PointerSortableArea
            onMove={(from, to) =>
              dockArrangement.setArrangement({
                ...arrangement,
                order: moveWithin(arrangement.order, earIds, from, to),
              })
            }
          >
            {ears.map(({ id, label, icon }, index) => (
              <Fragment key={id}>
                {splitAt > 0 && index === 0 && <TrayGroup>Preparação</TrayGroup>}
                {splitAt === index && (
                  <>
                    <TrayRule />
                    <TrayGroup>Sessão</TrayGroup>
                  </>
                )}
                <SortableTrayButton
                  sortId={id}
                  index={index}
                  side="right"
                  icon={icon}
                  label={label}
                  expanded={isOpen(id)}
                  controls={isOpen(id) ? panelId(id) : undefined}
                  onClick={() => onToggle(id)}
                />
              </Fragment>
            ))}
          </PointerSortableArea>
        )}
      </SideTray>
      <div className={COLUMN}>
        {ordered
          .filter(({ id }) => isOpen(id))
          .map(({ id, label, content }) => (
            <div key={id} id={panelId(id)} className={PANEL} data-stage-cover>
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
