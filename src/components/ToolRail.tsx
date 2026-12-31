import {
  IconAdjustmentsHorizontal,
  IconCloud,
  IconCone,
  IconDoor,
  IconDots,
  IconEraser,
  IconHandStop,
  IconLayoutSidebarRight,
  IconMapPin,
  IconPencil,
  IconPointer,
  IconRuler2,
  IconShape,
  IconTypography,
  IconUser,
  type TablerIcon,
} from "@tabler/icons-react";
import { Menu } from "@base-ui/react/menu";
import { useSortable } from "@dnd-kit/react/sortable";
import { useState, type ComponentProps, type ElementType } from "react";
import { PointerSortableArea } from "@/components/SortableArea";
import { Tooltip } from "@/components/Tooltip";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useMediaQuery } from "@/hooks/browser";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { localArrangement, moveWithin } from "@/utils/tabletop/editor/preferences";
import type { ToolId } from "@/types/editor";

interface ToolDefinition {
  id: ToolId;
  label: string;
  shortcut: string;
  icon: TablerIcon;
}

interface ToolFamily {
  id: string;
  label: string;
  tools: readonly [ToolId, ...ToolId[]];
}

interface ToolRailProps {
  tool: ToolId;
  panelOpen: boolean;
  showMenu: boolean;
  onToolChange: (tool: ToolId) => void;
  onCustomize: () => void;
  onTogglePanel: () => void;
}

export const TOOLS = [
  { id: "select", label: "Selecionar", shortcut: "V", icon: IconPointer },
  { id: "pan", label: "Mover o mapa", shortcut: "H", icon: IconHandStop },
  { id: "token", label: "Pôr token", shortcut: "T", icon: IconUser },
  { id: "fog", label: "Névoa", shortcut: "F", icon: IconCloud },
  { id: "draw", label: "Lápis", shortcut: "P", icon: IconPencil },
  { id: "erase", label: "Borracha", shortcut: "B", icon: IconEraser },
  { id: "shape", label: "Formas", shortcut: "S", icon: IconShape },
  { id: "measure", label: "Medir", shortcut: "M", icon: IconRuler2 },
  { id: "door", label: "Porta", shortcut: "J", icon: IconDoor },
  { id: "template", label: "Área de efeito", shortcut: "E", icon: IconCone },
  { id: "stamp", label: "Marcar", shortcut: "I", icon: IconMapPin },
  { id: "text", label: "Texto", shortcut: "X", icon: IconTypography },
] as const satisfies readonly [ToolDefinition, ...ToolDefinition[]];

export const TOOL_FAMILIES: readonly ToolFamily[] = [
  { id: "draw", label: "Desenhar", tools: ["draw", "erase", "shape"] },
  { id: "note", label: "Anotar", tools: ["stamp", "text"] },
];

export function familyOf(tool: ToolId) {
  return TOOL_FAMILIES.find((family) => family.tools.includes(tool));
}

export function toolById(tool: ToolId) {
  return TOOLS.find(({ id }) => id === tool) ?? TOOLS[0];
}

function entryOf(tool: ToolId) {
  return familyOf(tool)?.tools[0] ?? tool;
}

const RAIL_ENTRIES = TOOLS.map(({ id }) => id).filter((id) => entryOf(id) === id);
const DRAWER_KEY = "drawer";

export const railArrangement = localArrangement<ToolId>("dicenode-rail", RAIL_ENTRIES, [
  "token",
  "door",
  "template",
  "stamp",
]);

function useRememberedTools(tool: ToolId, hidden: readonly ToolId[]) {
  const [remembered, setRemembered] = useState<Record<string, ToolId>>({});
  const family = familyOf(tool);
  const entry = entryOf(tool);
  const inDrawer = hidden.includes(entry);
  if (
    (family && remembered[family.id] !== tool) ||
    (inDrawer && remembered[DRAWER_KEY] !== entry)
  ) {
    setRemembered({
      ...remembered,
      ...(family && { [family.id]: tool }),
      ...(inDrawer && { [DRAWER_KEY]: entry }),
    });
  }
  const promoted = remembered[DRAWER_KEY];
  return {
    shownTool: (entry: ToolId) => {
      const entryFamily = familyOf(entry);
      return toolById(entryFamily ? (remembered[entryFamily.id] ?? entry) : entry);
    },
    promoted: promoted && hidden.includes(promoted) ? promoted : undefined,
  };
}

const COMPACT_LIMIT = 5;
const NARROW_LIMIT = 4;
const NARROW_QUERY = "(max-width: 359px)";
const ROOM_FOR_ALL_QUERY = "(min-width: 1181px)";

const SHORT_LABELS: Partial<Record<ToolId, string>> = {
  pan: "Mover mapa",
  token: "Token",
  template: "Área",
};

const COMPACT_LABELS: Partial<Record<ToolId, string>> = {
  select: "Seleção",
  pan: "Mover",
};

function entryLabel(entry: ToolId) {
  return familyOf(entry)?.label ?? toolById(entry).label;
}

export const RAIL_ITEMS = RAIL_ENTRIES.map((entry) => ({
  id: entry,
  label: entryLabel(entry),
  icon: toolById(entry).icon,
}));

function DockButton({
  as: Box = "button",
  icon: DockIcon,
  name,
  ...props
}: ComponentProps<"button"> & { as?: ElementType; icon: TablerIcon; name: string }) {
  return (
    <Box
      type="button"
      className="grid not-in-data-compact:flex-none justify-items-center content-center gap-[5px] h-[54px] xl:not-in-data-compact:min-w-[78px] xl:not-in-data-compact:px-2.5 max-xl:not-in-data-compact:min-w-[62px] max-xl:not-in-data-compact:px-1 [font:600_var(--text-xs)/1.35_var(--font-sans)] whitespace-nowrap text-muted bg-transparent border-0 rounded-md cursor-pointer [transition:background-color_var(--duration-state)_var(--ease-out),color_var(--duration-state)_var(--ease-out)] [&_svg]:size-[21px] not-aria-pressed:hover:text-text not-aria-pressed:hover:bg-hover aria-expanded:text-text aria-pressed:text-text aria-pressed:bg-brand-soft aria-pressed:shadow-[inset_0_0_0_1px_var(--brand)] aria-pressed:[&_svg]:text-brand-ink data-dragging:z-1 data-dragging:cursor-grabbing data-dragging:shadow-lg focus-visible:[outline:2px_solid_var(--brand)] focus-visible:outline-offset-[-2px] in-data-compact:flex-[1_1_0] in-data-compact:min-w-max in-data-compact:px-0.5"
      {...props}
    >
      <DockIcon aria-hidden="true" stroke={1.8} />
      <span aria-hidden="true">{name}</span>
    </Box>
  );
}

interface ToolButtonProps extends ComponentProps<"button"> {
  icon: TablerIcon;
  name: string;
  tooltip: ComponentProps<typeof Tooltip>["label"];
}

function ToolButton({ tooltip, ...props }: ToolButtonProps) {
  return (
    <Tooltip side="top" label={tooltip}>
      <DockButton {...props} />
    </Tooltip>
  );
}

function SortableToolButton({
  sortId,
  index,
  ...props
}: ToolButtonProps & { sortId: string; index: number }) {
  const { ref, isDragging } = useSortable({ id: sortId, index });
  return <ToolButton {...props} ref={ref} data-dragging={isDragging || undefined} />;
}

export function ToolRail({
  tool,
  panelOpen,
  showMenu,
  onToolChange,
  onCustomize,
  onTogglePanel,
}: ToolRailProps) {
  const arrangement = railArrangement.useArrangement();
  const [menuOpen, setMenuOpen] = useState(false);
  const compact = useCompactLayout();
  const roomForAll = useMediaQuery(ROOM_FOR_ALL_QUERY);
  const narrow = useMediaQuery(NARROW_QUERY);
  const allVisible = arrangement.order.filter((entry) => !arrangement.hidden.includes(entry));
  const limit = roomForAll ? allVisible.length : narrow ? NARROW_LIMIT : COMPACT_LIMIT;
  const effectiveHidden = [...arrangement.hidden, ...allVisible.slice(limit)];
  const { shownTool, promoted } = useRememberedTools(tool, effectiveHidden);
  const visible = allVisible.slice(0, limit);
  const drawer = arrangement.order.filter(
    (entry) => effectiveHidden.includes(entry) && (!roomForAll || entry !== promoted),
  );
  const drawerActive = !roomForAll && effectiveHidden.includes(entryOf(tool));
  const buttonProps = (entry: ToolId) => {
    const shown = shownTool(entry);
    const family = familyOf(entry);
    const label = entryLabel(entry);
    return {
      icon: shown.icon,
      name: (compact && COMPACT_LABELS[entry]) || SHORT_LABELS[entry] || label,
      tooltip: (
        <>
          {family ? `${family.label}: ${shown.label}` : shown.label}
          <kbd>{shown.shortcut}</kbd>
        </>
      ),
      "aria-label": label,
      "aria-pressed": entryOf(tool) === entry,
      "aria-keyshortcuts": (family?.tools ?? [entry])
        .map((member) => toolById(member).shortcut)
        .join(" "),
      onClick: () => onToolChange(shown.id),
      "data-tour": `tool-${entry}`,
    };
  };

  return (
    <div className="absolute z-4 bottom-3.5 left-0 right-(--tray-space) grid justify-items-center pointer-events-none in-data-compact:inset-x-0 in-data-compact:bottom-0">
      <nav
        className="flex gap-0.5 p-[5px] bg-surface border border-line rounded-lg shadow-md pointer-events-auto in-data-compact:w-full in-data-compact:p-[6px_6px_calc(6px+env(safe-area-inset-bottom))] in-data-compact:border-x-0 in-data-compact:border-b-0 in-data-compact:rounded-none in-data-compact:shadow-none"
        aria-label="Ferramentas"
      >
        <PointerSortableArea
          onMove={(from, to) =>
            railArrangement.setArrangement({
              ...arrangement,
              order: moveWithin(arrangement.order, visible, from, to),
            })
          }
        >
          {visible.map((entry, index) => (
            <SortableToolButton key={entry} sortId={entry} index={index} {...buttonProps(entry)} />
          ))}
        </PointerSortableArea>
        {roomForAll && promoted && <ToolButton {...buttonProps(promoted)} />}
        <Menu.Root open={showMenu || menuOpen} onOpenChange={setMenuOpen} modal={!showMenu}>
          <Tooltip side="top" label="Mais ferramentas">
            <DockButton
              as={Menu.Trigger}
              icon={drawerActive ? shownTool(entryOf(tool)).icon : IconDots}
              name="Mais"
              aria-label="Mais ferramentas"
              aria-pressed={drawerActive || undefined}
              data-tour="more"
            />
          </Tooltip>
          <MenuPopup side="top" sideOffset={10}>
            {drawer.map((entry) => {
              const shown = shownTool(entry);
              const Icon = shown.icon;
              return (
                <MenuItem
                  key={entry}
                  onClick={() => onToolChange(shown.id)}
                  data-tour={`tool-${entry}`}
                >
                  <Icon aria-hidden="true" stroke={1.6} />
                  {entryLabel(entry)}
                  <kbd>{shown.shortcut}</kbd>
                </MenuItem>
              );
            })}
            {drawer.length > 0 && <MenuSeparator />}
            <MenuItem onClick={onCustomize} data-tour="arrange">
              <IconAdjustmentsHorizontal aria-hidden="true" stroke={1.6} />
              Arrumar ferramentas e painéis
            </MenuItem>
          </MenuPopup>
        </Menu.Root>
        {compact && (
          <DockButton
            icon={IconLayoutSidebarRight}
            name="Painel"
            aria-label="Painel"
            aria-expanded={panelOpen}
            onClick={onTogglePanel}
          />
        )}
      </nav>
    </div>
  );
}
