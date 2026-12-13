import {
  IconAdjustmentsHorizontal,
  IconChevronsLeft,
  IconChevronsRight,
  IconCloudFog,
  IconCone,
  IconDoor,
  IconDots,
  IconEraser,
  IconHandStop,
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
import { useState, type Ref } from "react";
import { PointerSortableArea } from "@/components/SortableArea";
import { Tooltip } from "@/components/Tooltip";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import {
  localArrangement,
  moveWithin,
  setButtonLabels,
  useButtonLabels,
} from "@/utils/tabletop/editor/preferences";
import type { ToolId } from "@/types/editor";
import styles from "@/styles/tabletop.module.scss";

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
  onToolChange: (tool: ToolId) => void;
  onCustomize: () => void;
}

export const TOOLS = [
  { id: "select", label: "Selecionar", shortcut: "V", icon: IconPointer },
  { id: "pan", label: "Mover a vista", shortcut: "H", icon: IconHandStop },
  { id: "token", label: "Pôr token", shortcut: "T", icon: IconUser },
  { id: "fog", label: "Névoa", shortcut: "F", icon: IconCloudFog },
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

function entryLabel(entry: ToolId) {
  return familyOf(entry)?.label ?? toolById(entry).label;
}

export const RAIL_ITEMS = RAIL_ENTRIES.map((entry) => ({
  id: entry,
  label: entryLabel(entry),
  icon: toolById(entry).icon,
}));

interface RailButtonProps {
  entry: ToolId;
  shown: ToolDefinition;
  active: boolean;
  onPick: (tool: ToolId) => void;
  ref?: Ref<HTMLButtonElement>;
  dragging?: boolean;
}

function RailButton({ entry, shown, active, onPick, ref, dragging }: RailButtonProps) {
  const family = familyOf(entry);
  const Icon = shown.icon;
  return (
    <Tooltip
      side="right"
      label={
        <>
          {family ? `${family.label}: ${shown.label}` : shown.label}
          <kbd>{shown.shortcut}</kbd>
        </>
      }
    >
      <button
        ref={ref}
        type="button"
        className={`${styles.toolRailTool} md:in-data-labels:flex md:in-data-labels:justify-start md:in-data-labels:gap-2.5 md:in-data-labels:w-[var(--dnd-width,auto)] md:in-data-labels:pl-3 md:in-data-labels:pr-4 md:max-xl:h-[42px] md:max-xl:not-in-data-labels:w-[42px] max-md:flex-[1_1_0] max-md:w-auto max-md:min-w-0 max-md:max-w-[46px] max-md:h-11`}
        aria-label={entryLabel(entry)}
        aria-pressed={active}
        aria-keyshortcuts={(family?.tools ?? [entry])
          .map((member) => toolById(member).shortcut)
          .join(" ")}
        data-dragging={dragging || undefined}
        onClick={() => onPick(shown.id)}
      >
        <Icon aria-hidden="true" stroke={1.6} />
        <span
          className={`${styles.toolRailName} md:in-data-labels:inline md:in-data-labels:whitespace-nowrap md:in-data-labels:[font:600_12px/1_var(--font-sans)]`}
          aria-hidden="true"
        >
          {entryLabel(entry)}
        </span>
      </button>
    </Tooltip>
  );
}

function SortableRailButton({ index, ...props }: RailButtonProps & { index: number }) {
  const { ref, isDragging } = useSortable({ id: props.entry, index });
  return <RailButton {...props} ref={ref} dragging={isDragging} />;
}

export function ToolRail({ tool, onToolChange, onCustomize }: ToolRailProps) {
  const arrangement = railArrangement.useArrangement();
  const { shownTool, promoted } = useRememberedTools(tool, arrangement.hidden);
  const compact = useCompactLayout();
  const labels = useButtonLabels();
  const LabelsIcon = labels ? IconChevronsLeft : IconChevronsRight;
  const visible = arrangement.order.filter((entry) => !arrangement.hidden.includes(entry));
  const drawer = arrangement.order.filter(
    (entry) => arrangement.hidden.includes(entry) && entry !== promoted,
  );
  const buttonProps = (entry: ToolId) => ({
    entry,
    shown: shownTool(entry),
    active: entryOf(tool) === entry,
    onPick: onToolChange,
  });

  return (
    <nav
      className={`${styles.toolRailRail} md:in-data-labels:items-stretch max-md:top-auto max-md:right-(--edge) max-md:bottom-(--edge) max-md:flex-row max-md:justify-between max-md:gap-[3px] max-md:p-1 max-lg:[&_[data-labels-toggle]]:hidden`}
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
          <SortableRailButton key={entry} index={index} {...buttonProps(entry)} />
        ))}
      </PointerSortableArea>
      <span
        className={`${styles.toolRailRule} md:in-data-labels:self-center max-md:self-center max-md:w-px max-md:h-[60%]`}
        aria-hidden="true"
      />
      {promoted && <RailButton {...buttonProps(promoted)} />}
      <Menu.Root>
        <Tooltip side="right" label="Mais ferramentas">
          <Menu.Trigger
            className={`${styles.toolRailTool} md:in-data-labels:flex md:in-data-labels:justify-start md:in-data-labels:gap-2.5 md:in-data-labels:w-[var(--dnd-width,auto)] md:in-data-labels:pl-3 md:in-data-labels:pr-4 md:max-xl:h-[42px] md:max-xl:not-in-data-labels:w-[42px] max-md:flex-[1_1_0] max-md:w-auto max-md:min-w-0 max-md:max-w-[46px] max-md:h-11`}
            aria-label="Mais ferramentas"
          >
            <IconDots aria-hidden="true" stroke={1.6} />
            <span
              className={`${styles.toolRailName} md:in-data-labels:inline md:in-data-labels:whitespace-nowrap md:in-data-labels:[font:600_12px/1_var(--font-sans)]`}
              aria-hidden="true"
            >
              Mais
            </span>
          </Menu.Trigger>
        </Tooltip>
        <Menu.Portal>
          <Menu.Positioner side={compact ? "top" : "right"} align="end" sideOffset={10}>
            <Menu.Popup className={styles.tableMenuPopup}>
              {drawer.map((entry) => {
                const shown = shownTool(entry);
                const Icon = shown.icon;
                return (
                  <Menu.Item
                    key={entry}
                    className={styles.tableMenuItem}
                    onClick={() => onToolChange(shown.id)}
                  >
                    <span className={styles.toolRailMoreName}>
                      <Icon aria-hidden="true" stroke={1.6} />
                      {entryLabel(entry)}
                    </span>
                    <kbd>{shown.shortcut}</kbd>
                  </Menu.Item>
                );
              })}
              {drawer.length > 0 && <Menu.Separator className={styles.tableMenuSeparator} />}
              <Menu.Item className={styles.tableMenuItem} onClick={onCustomize}>
                <span className={styles.toolRailMoreName}>
                  <IconAdjustmentsHorizontal aria-hidden="true" stroke={1.6} />
                  Arrumar trilho e painéis
                </span>
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <span
        className={`${styles.toolRailRule} md:in-data-labels:self-center max-md:self-center max-md:w-px max-md:h-[60%]`}
        data-labels-toggle
        aria-hidden="true"
      />
      <button
        type="button"
        className={`${styles.toolRailTool} md:in-data-labels:flex md:in-data-labels:justify-start md:in-data-labels:gap-2.5 md:in-data-labels:w-[var(--dnd-width,auto)] md:in-data-labels:pl-3 md:in-data-labels:pr-4 md:max-xl:h-[42px] md:max-xl:not-in-data-labels:w-[42px] max-md:flex-[1_1_0] max-md:w-auto max-md:min-w-0 max-md:max-w-[46px] max-md:h-11`}
        aria-label={labels ? "Recolher nomes" : "Mostrar nomes"}
        data-labels-toggle
        onClick={() => setButtonLabels(!labels)}
      >
        <LabelsIcon aria-hidden="true" stroke={1.6} />
        <span
          className={`${styles.toolRailName} md:in-data-labels:inline md:in-data-labels:whitespace-nowrap md:in-data-labels:[font:600_12px/1_var(--font-sans)]`}
          aria-hidden="true"
        >
          Recolher nomes
        </span>
      </button>
    </nav>
  );
}
