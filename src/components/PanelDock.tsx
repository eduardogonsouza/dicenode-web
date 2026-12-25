import {
  IconAdjustments,
  IconClock,
  IconDeviceTv,
  IconDice5,
  IconDots,
  IconHammer,
  IconListNumbers,
  IconMusic,
  IconSkull,
  IconStack2,
  type TablerIcon,
} from "@tabler/icons-react";
import { Menu } from "@base-ui/react/menu";
import { useSortable } from "@dnd-kit/react/sortable";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { MenuItem, MenuPopup } from "@/components/Menu";
import { PointerSortableArea } from "@/components/SortableArea";
import { Tooltip } from "@/components/Tooltip";
import { localArrangement, moveWithin } from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";
import { dockEntries, type TableMode } from "@/utils/tabletop/shell/tableMode";

export const PANELS = {
  library: { label: "Biblioteca", tab: "Biblioteca", icon: IconSkull },
  scene: { label: "Cena", tab: "Cena", icon: IconAdjustments },
  layers: { label: "Camadas", tab: "Camadas", icon: IconStack2 },
  initiative: { label: "Ordem de ação", tab: "Ação", icon: IconListNumbers },
  dice: { label: "Dados", tab: "Dados", icon: IconDice5 },
  clocks: { label: "Relógios e recursos", tab: "Relógios", icon: IconClock },
  audio: { label: "Áudio", tab: "Áudio", icon: IconMusic },
  monitor: { label: "Jogadores veem", tab: "Jogadores", icon: IconDeviceTv },
  forge: { label: "Forja", tab: "Forja", icon: IconHammer },
} as const satisfies Record<DockPanelId, { label: string; tab: string; icon: TablerIcon }>;

export const dockArrangement = localArrangement<DockPanelId>(
  "dicenode-dock",
  Object.keys(PANELS) as DockPanelId[],
  [],
);

export interface DockEntry {
  id: DockPanelId;
  label: string;
  tab: string;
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

function PanelTab({
  tab,
  label,
  icon: Icon,
  open,
  controls,
  dragging,
  ...props
}: Omit<ComponentProps<"button">, "id"> &
  Omit<DockEntry, "id" | "content"> & { open: boolean; controls: string; dragging?: boolean }) {
  return (
    <button
      type="button"
      className="grid flex-[1_1_0] justify-items-center gap-1 min-w-0 min-h-[54px] py-2 px-0 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted bg-transparent border-0 rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] [&_svg]:size-5 not-aria-expanded:hover:text-text not-aria-expanded:hover:bg-hover aria-expanded:text-text aria-expanded:bg-brand-soft aria-expanded:shadow-[inset_0_0_0_1px_var(--brand)] aria-expanded:[&_svg]:text-brand-ink data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:shadow-lg focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
      aria-label={label}
      aria-expanded={open}
      aria-controls={open ? controls : undefined}
      data-dragging={dragging || undefined}
      {...props}
    >
      <Icon aria-hidden="true" stroke={1.8} />
      <span className="max-w-full truncate" aria-hidden="true">
        {tab}
      </span>
    </button>
  );
}

function SortablePanelTab({
  sortId,
  index,
  ...props
}: ComponentProps<typeof PanelTab> & { sortId: string; index: number }) {
  const { ref, isDragging } = useSortable({ id: sortId, index });
  return <PanelTab {...props} ref={ref} dragging={isDragging} />;
}

export function PanelDock({ entries, mode, isOpen, onToggle }: PanelDockProps) {
  const arrangement = dockArrangement.useArrangement();
  const groups = dockEntries(
    mode,
    arrangement.order,
    arrangement.hidden,
    entries.map(({ id }) => id),
  );
  const entriesOf = (ids: readonly DockPanelId[]) =>
    ids.flatMap((id) => entries.filter((entry) => entry.id === id));
  const main = entriesOf(groups.main);
  const others = entriesOf(groups.others);
  const openEntries = [...main, ...others].filter(({ id }) => isOpen(id));
  const openKey = openEntries.map(({ id }) => id).join(" ");
  const previousOpenKey = useRef(openKey);

  useEffect(() => {
    const before = previousOpenKey.current.split(" ");
    previousOpenKey.current = openKey;
    const opened = openKey.split(" ").find((id) => id && !before.includes(id));
    if (opened) document.getElementById(`painel-${opened}`)?.scrollIntoView({ block: "nearest" });
  }, [openKey]);

  const tabProps = ({ id, label, tab, icon }: DockEntry) => ({
    label,
    tab,
    icon,
    open: isOpen(id),
    controls: panelId(id),
    onClick: () => onToggle(id),
  });

  return (
    <aside
      className="absolute z-3 top-[calc(var(--bar)+var(--edge))] right-(--edge) flex flex-col w-(--dock-card-width) overflow-hidden text-text bg-surface border border-line rounded-lg not-in-data-compact:data-open:bottom-3.5 in-data-compact:top-auto in-data-compact:right-2 in-data-compact:bottom-(--dock-space) in-data-compact:h-[min(56dvh,460px)] in-data-compact:shadow-lg in-data-compact:[transition:translate_320ms_var(--ease-out),visibility_320ms] in-data-compact:not-data-open:invisible in-data-compact:not-data-open:translate-y-[calc(100%+100px)]"
      data-open={openEntries.length > 0 || undefined}
      data-stage-cover
    >
      <nav className="flex flex-none gap-1 p-1.5 border-b border-line" aria-label="Painéis">
        <PointerSortableArea
          onMove={(from, to) =>
            dockArrangement.setArrangement({
              ...arrangement,
              order: moveWithin(arrangement.order, groups.main, from, to),
            })
          }
        >
          {main.map((entry, index) => (
            <SortablePanelTab key={entry.id} sortId={entry.id} index={index} {...tabProps(entry)} />
          ))}
        </PointerSortableArea>
        {others
          .filter(({ id }) => isOpen(id))
          .map((entry) => (
            <PanelTab key={entry.id} {...tabProps(entry)} />
          ))}
        <Menu.Root>
          <Tooltip side="bottom" label="Mais painéis">
            <Menu.Trigger
              className="grid justify-items-center gap-1 max-xl:flex-none max-xl:w-11 xl:flex-[1_1_0] min-h-[54px] py-2 px-0 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted bg-transparent border-0 rounded-md cursor-pointer hover:text-text hover:bg-hover data-popup-open:text-text focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] [&_svg]:size-5"
              aria-label="Mais painéis"
            >
              <IconDots aria-hidden="true" stroke={1.8} />
              <span aria-hidden="true">Mais</span>
            </Menu.Trigger>
          </Tooltip>
          <MenuPopup>
            {others.map(({ id, label, icon: Icon }) => (
              <MenuItem key={id} onClick={() => onToggle(id)}>
                <Icon aria-hidden="true" stroke={1.6} />
                {isOpen(id) ? `Fechar ${label}` : label}
              </MenuItem>
            ))}
          </MenuPopup>
        </Menu.Root>
      </nav>
      {openEntries.length > 0 && (
        <div className="flex flex-col flex-1 gap-5 min-h-0 p-3.5 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]">
          {openEntries.map(({ id, content }) => (
            <div
              key={id}
              id={panelId(id)}
              className="group/panel flex-none scroll-mt-3.5 min-w-0 max-w-full [overflow-wrap:anywhere] only:has-[[data-fill]]:h-full *:min-w-0 [&>section]:p-0 [&>section]:bg-transparent [&>section]:border-0 [&>section]:rounded-none [&>section>header]:items-center [&>section>header]:pb-0 [&>section>header]:border-b-0 [&>section>header>h2]:text-[length:var(--text-lg)] [&>section>header>h2]:font-bold [&>section:has([data-fill])]:h-full [&>section:has([data-fill])]:grid-rows-[auto_minmax(0,1fr)] [&_p]:text-[length:var(--text-sm)] [&_[data-text-button]]:max-w-full [&_[data-text-button]]:h-auto [&_[data-text-button]]:whitespace-normal [&_[data-text-button]]:text-balance [&_[data-text-button]]:leading-[1.25] [&_[data-text-button]]:py-2"
            >
              {content}
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
