import {
  IconAdjustments,
  IconClock,
  IconDeviceTv,
  IconDice5,
  IconHammer,
  IconLayoutSidebarRightCollapse,
  IconListNumbers,
  IconMusic,
  IconSkull,
  IconStack2,
  type TablerIcon,
} from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/react/sortable";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { PointerSortableArea } from "@/components/SortableArea";
import { PanelGrip, usePanelCap } from "@/components/ToolPanel";
import { localArrangement, moveWithin } from "@/utils/tabletop/editor/preferences";
import type { DockPanelId } from "@/types/editor";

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
  isOpen: (panel: DockPanelId) => boolean;
  onToggle: (panel: DockPanelId) => void;
  onCollapse: () => void;
}

const DOCK_HEIGHT_KEY = "dicenode-dock-height";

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
      className="grid justify-items-center gap-1 min-w-0 min-h-[54px] py-2 px-0 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted bg-transparent border-0 rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] [&_svg]:size-5 not-aria-expanded:hover:text-text not-aria-expanded:hover:bg-hover aria-expanded:text-text aria-expanded:bg-brand-soft aria-expanded:shadow-[inset_0_0_0_1px_var(--brand)] aria-expanded:[&_svg]:text-brand-ink data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:shadow-lg focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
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

export function PanelDock({ entries, isOpen, onToggle, onCollapse }: PanelDockProps) {
  const arrangement = dockArrangement.useArrangement();
  const shown = arrangement.order
    .filter((id) => isOpen(id) || !arrangement.hidden.includes(id))
    .flatMap((id) => entries.filter((entry) => entry.id === id));
  const openEntries = shown.filter(({ id }) => isOpen(id));
  const openKey = openEntries.map(({ id }) => id).join(" ");
  const previousOpenKey = useRef(openKey);
  const { panelRef, style, grip } = usePanelCap(DOCK_HEIGHT_KEY);

  useEffect(() => {
    const before = previousOpenKey.current.split(" ");
    previousOpenKey.current = openKey;
    if (panelRef.current?.closest("[data-touring]")) {
      panelRef.current.scrollTo({ top: 0 });
      return;
    }
    const opened = openKey.split(" ").find((id) => id && !before.includes(id));
    if (opened) document.getElementById(`painel-${opened}`)?.scrollIntoView({ block: "nearest" });
  }, [openKey, panelRef]);

  const tabProps = ({ id, label, tab, icon }: DockEntry) => ({
    label,
    tab,
    icon,
    open: isOpen(id),
    controls: panelId(id),
    onClick: () => onToggle(id),
    "data-tour": `panel-${id}`,
  });

  return (
    <aside
      ref={panelRef}
      style={style}
      data-capped={style ? "" : undefined}
      className="absolute z-3 top-[calc(var(--bar)+var(--edge))] right-(--edge) flex flex-col w-(--dock-card-width) not-in-data-compact:overflow-hidden landscape:in-data-compact:overflow-y-auto not-in-data-compact:not-data-open:w-[84px] not-in-data-compact:not-data-open:max-h-[calc(100%-var(--bar)-2*var(--edge))] not-in-data-compact:not-data-open:overflow-y-auto [scrollbar-width:thin] text-text bg-surface border border-line rounded-lg not-in-data-compact:data-open:bottom-3.5 in-data-compact:top-auto in-data-compact:right-2 in-data-compact:bottom-(--dock-space) in-data-compact:not-data-capped:h-[min(56dvh,460px)] in-data-compact:data-capped:h-(--panel-cap) in-data-compact:max-h-[calc(100%-var(--bar)-var(--strip)-var(--dock-space)-8px)] in-data-compact:shadow-lg in-data-compact:not-in-data-touring:[transition:translate_320ms_var(--ease-out),visibility_320ms] in-data-compact:not-data-open:invisible in-data-compact:not-data-open:translate-y-[calc(100%+100px)]"
      data-open={openEntries.length > 0 || undefined}
      data-stage-cover
      data-tour="dock"
    >
      <PanelGrip {...grip} label="dos painéis" floating />
      <nav
        className="grid flex-none grid-cols-[repeat(auto-fit,minmax(62px,1fr))] gap-1 p-1.5 in-data-compact:pt-4 border-b border-line"
        aria-label="Painéis"
      >
        <PointerSortableArea
          onMove={(from, to) =>
            dockArrangement.setArrangement({
              ...arrangement,
              order: moveWithin(
                arrangement.order,
                shown.map(({ id }) => id),
                from,
                to,
              ),
            })
          }
        >
          {shown.map((entry, index) => (
            <SortablePanelTab key={entry.id} sortId={entry.id} index={index} {...tabProps(entry)} />
          ))}
        </PointerSortableArea>
        {openEntries.length > 0 && (
          <button
            type="button"
            className="grid justify-items-center gap-1 in-data-compact:hidden min-w-0 min-h-[54px] py-2 px-0 [font:600_var(--text-xs)/1.35_var(--font-sans)] text-muted bg-transparent border-0 rounded-md cursor-pointer [&_svg]:size-5 hover:text-text hover:bg-hover focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px]"
            aria-label="Recolher painéis"
            onClick={(event) => {
              event.currentTarget.parentElement
                ?.querySelector<HTMLElement>("[aria-expanded=true]")
                ?.focus();
              onCollapse();
            }}
          >
            <IconLayoutSidebarRightCollapse aria-hidden="true" stroke={1.8} />
            <span aria-hidden="true">Recolher</span>
          </button>
        )}
      </nav>
      {openEntries.length > 0 && (
        <div
          className="flex flex-col flex-1 gap-5 min-h-0 p-3.5 rounded-b-lg overflow-y-auto landscape:in-data-compact:flex-none landscape:in-data-compact:overflow-visible overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--line-strong)_transparent]"
          data-shrink
        >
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
