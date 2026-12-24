import {
  IconBox,
  IconClockHour4,
  IconDeviceTv,
  IconDice5,
  IconDots,
  IconLayoutSidebarRight,
  IconListNumbers,
  IconMap,
  IconMusic,
  IconStack2,
  IconX,
  type TablerIcon,
} from "@tabler/icons-react";
import { Menu } from "@base-ui/react/menu";
import { IconButton } from "@/components/IconButton";
import { MenuChoice, MenuGroupLabel, MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { useEffect, useRef, type ReactNode } from "react";
import { IconForge } from "@/screens/Players/components/IconForge";
import { PointerSortableArea } from "@/components/SortableArea";
import {
  SideTray,
  SortableTrayButton,
  TrayBox,
  TrayButton,
  TrayName,
  TrayRule,
} from "@/components/SideTray";
import { Tooltip } from "@/components/Tooltip";
import { localArrangement, moveWithin, setDockLabels } from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";
import { dockEntries, TABLE_MODES, type TableMode } from "@/utils/tabletop/shell/tableMode";

export const PANELS = {
  library: { label: "Biblioteca", icon: IconBox },
  scene: { label: "Cena", icon: IconMap },
  layers: { label: "Camadas", icon: IconStack2 },
  initiative: { label: "Ordem de ação", icon: IconListNumbers },
  dice: { label: "Dados", icon: IconDice5 },
  clocks: { label: "Relógios e recursos", icon: IconClockHour4 },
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
  mode: TableMode;
  isOpen: (panel: DockPanelId) => boolean;
  onToggle: (panel: DockPanelId) => void;
}

function panelId(panel: DockPanelId) {
  return `painel-${panel}`;
}

function useDockGroups({ entries, mode }: Pick<PanelDockProps, "entries" | "mode">) {
  const { order, hidden } = dockArrangement.useArrangement();
  const { main, others } = dockEntries(
    mode,
    order,
    hidden,
    entries.map(({ id }) => id),
  );
  const entriesOf = (ids: readonly DockPanelId[]) =>
    ids.flatMap((id) => entries.filter((entry) => entry.id === id));
  return { main: entriesOf(main), others: entriesOf(others) };
}

function PanelItems({
  entries,
  isOpen,
  onToggle,
}: Pick<PanelDockProps, "entries" | "isOpen" | "onToggle">) {
  return entries.map(({ id, label, icon: Icon }) => (
    <MenuItem key={id} onClick={() => onToggle(id)}>
      <Icon aria-hidden="true" stroke={1.6} />
      {isOpen(id) ? `Fechar ${label}` : label}
    </MenuItem>
  ));
}

export function PanelDrawer({
  onModeChange,
  ...dock
}: PanelDockProps & { onModeChange: (mode: TableMode) => void }) {
  const { main, others } = useDockGroups(dock);
  return (
    <Menu.Root>
      <TrayBox as={Menu.Trigger} aria-label="Painel">
        <IconLayoutSidebarRight aria-hidden="true" stroke={1.6} />
        <TrayName>Painel</TrayName>
      </TrayBox>
      <MenuPopup side="top" sideOffset={10}>
        <Menu.RadioGroup
          aria-label="Modo da mesa"
          value={dock.mode}
          onValueChange={(mode: TableMode) => onModeChange(mode)}
        >
          {TABLE_MODES.map(({ value, label }) => (
            <MenuChoice key={value} value={value} closeOnClick={false}>
              {label}
            </MenuChoice>
          ))}
        </Menu.RadioGroup>
        <MenuSeparator />
        <PanelItems {...dock} entries={main} />
        <Menu.Group>
          <MenuSeparator />
          <MenuGroupLabel>Outros painéis</MenuGroupLabel>
          <PanelItems {...dock} entries={others} />
        </Menu.Group>
      </MenuPopup>
    </Menu.Root>
  );
}

export function PanelDock({ named, ...dock }: PanelDockProps & { named: boolean }) {
  const { isOpen, onToggle } = dock;
  const arrangement = dockArrangement.useArrangement();
  const { main, others } = useDockGroups(dock);
  const openOthers = others.filter(({ id }) => isOpen(id));
  const mainIds = main.map(({ id }) => id);
  const compact = useCompactLayout();
  const ordered = [...main, ...others];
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
      {!compact && (
        <SideTray
          label="Painéis"
          namesOf="dos painéis"
          side="right"
          named={named}
          onNamedChange={setDockLabels}
          className={named ? "w-[var(--tray-width)]" : ""}
        >
          <PointerSortableArea
            onMove={(from, to) =>
              dockArrangement.setArrangement({
                ...arrangement,
                order: moveWithin(arrangement.order, mainIds, from, to),
              })
            }
          >
            {main.map(({ id, label, icon }, index) => (
              <SortableTrayButton
                key={id}
                sortId={id}
                index={index}
                side="right"
                icon={icon}
                label={label}
                expanded={isOpen(id)}
                controls={isOpen(id) ? panelId(id) : undefined}
                onClick={() => onToggle(id)}
              />
            ))}
          </PointerSortableArea>
          <TrayRule />
          {openOthers.map(({ id, label, icon }) => (
            <TrayButton
              key={id}
              side="right"
              icon={icon}
              label={label}
              expanded
              controls={panelId(id)}
              onClick={() => onToggle(id)}
            />
          ))}
          <Menu.Root>
            <Tooltip side="left" label="Outros painéis">
              <TrayBox as={Menu.Trigger} aria-label="Outros painéis">
                <IconDots aria-hidden="true" stroke={1.6} />
                <TrayName>Outros painéis</TrayName>
              </TrayBox>
            </Tooltip>
            <MenuPopup side="left" align="start" sideOffset={10}>
              <PanelItems entries={others} isOpen={isOpen} onToggle={onToggle} />
            </MenuPopup>
          </Menu.Root>
        </SideTray>
      )}
      <div className="absolute z-3 top-[calc(var(--bar)+var(--edge))] right-(--tray-space) bottom-(--edge) flex flex-col gap-2.5 w-(--dock-card-width) overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:none] pointer-events-none in-data-compact:top-[calc(var(--bar)+var(--control-height,40px)+16px)] in-data-compact:right-(--edge) in-data-compact:bottom-[calc(var(--edge)+76px)]">
        {ordered
          .filter(({ id }) => isOpen(id))
          .map(({ id, label, content }) => (
            <div
              key={id}
              id={panelId(id)}
              className="relative flex-none min-w-0 max-w-full [overflow-wrap:anywhere] pointer-events-auto *:min-w-0 [&_p]:text-[length:var(--text-md)] in-data-compact:[&>section>header]:pr-12 [&_[data-text-button]]:max-w-full [&_[data-text-button]]:h-auto [&_[data-text-button]]:whitespace-normal [&_[data-text-button]]:text-balance [&_[data-text-button]]:leading-[1.25] [&_[data-text-button]]:py-2"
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
