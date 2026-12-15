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
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useMediaQuery } from "@/hooks/browser";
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

const PHONE_COMPACT_LIMIT = 4;
const TABLET_COMPACT_LIMIT = 6;

const TOOL_BUTTON_CLASS = `${styles.toolRailTool} not-in-data-compact:in-data-labels:flex not-in-data-compact:in-data-labels:justify-start not-in-data-compact:in-data-labels:gap-2.5 not-in-data-compact:in-data-labels:w-[var(--dnd-width,auto)] not-in-data-compact:in-data-labels:pl-3 not-in-data-compact:in-data-labels:pr-4 not-in-data-compact:max-xl:h-[42px] not-in-data-compact:max-xl:not-in-data-labels:w-[42px] in-data-compact:flex-[1_1_0] in-data-compact:w-auto in-data-compact:min-w-0 in-data-compact:max-w-none in-data-compact:h-14 in-data-compact:content-center in-data-compact:gap-0.5 in-data-compact:px-1`;

const TOOL_NAME_CLASS = `${styles.toolRailName} not-in-data-compact:in-data-labels:inline not-in-data-compact:in-data-labels:whitespace-nowrap not-in-data-compact:in-data-labels:[font:600_12px/1_var(--font-sans)] in-data-compact:block in-data-compact:max-w-full in-data-compact:overflow-hidden in-data-compact:text-ellipsis in-data-compact:whitespace-nowrap in-data-compact:text-center in-data-compact:[font:600_11px/1.15_var(--font-sans)]`;

const TOOL_RULE_CLASS = `${styles.toolRailRule} not-in-data-compact:in-data-labels:self-center in-data-compact:self-center in-data-compact:w-px in-data-compact:h-[60%]`;

const COMPACT_LABELS: Partial<Record<ToolId, string>> = {
  select: "Seleção",
  draw: "Traços",
  pan: "Mover",
  token: "Token",
  template: "Área",
};

function entryLabel(entry: ToolId) {
  return familyOf(entry)?.label ?? toolById(entry).label;
}

function compactEntryLabel(entry: ToolId) {
  return COMPACT_LABELS[entry] ?? entryLabel(entry);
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
  compact: boolean;
  onPick: (tool: ToolId) => void;
  ref?: Ref<HTMLButtonElement>;
  dragging?: boolean;
}

function RailButton({ entry, shown, active, compact, onPick, ref, dragging }: RailButtonProps) {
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
        className={TOOL_BUTTON_CLASS}
        aria-label={entryLabel(entry)}
        aria-pressed={active}
        aria-keyshortcuts={(family?.tools ?? [entry])
          .map((member) => toolById(member).shortcut)
          .join(" ")}
        data-dragging={dragging || undefined}
        onClick={() => onPick(shown.id)}
      >
        <Icon aria-hidden="true" stroke={1.6} />
        <span className={TOOL_NAME_CLASS} aria-hidden="true">
          {compact ? compactEntryLabel(entry) : entryLabel(entry)}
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
  const compact = useCompactLayout();
  const phone = useMediaQuery("(max-width: 560px)");
  const narrow = useMediaQuery("(max-width: 374px)");
  const compactLimit = narrow ? 3 : phone ? PHONE_COMPACT_LIMIT : TABLET_COMPACT_LIMIT;
  const labels = useButtonLabels();
  const LabelsIcon = labels ? IconChevronsLeft : IconChevronsRight;
  const allVisible = arrangement.order.filter((entry) => !arrangement.hidden.includes(entry));
  const compactOverflow = compact ? allVisible.slice(compactLimit) : [];
  const effectiveHidden = compact
    ? [...arrangement.hidden, ...compactOverflow]
    : arrangement.hidden;
  const { shownTool, promoted } = useRememberedTools(tool, effectiveHidden);
  const visible = compact ? allVisible.slice(0, compactLimit) : allVisible;
  const drawer = arrangement.order.filter(
    (entry) => effectiveHidden.includes(entry) && entry !== promoted,
  );
  const buttonProps = (entry: ToolId) => ({
    entry,
    shown: shownTool(entry),
    active: entryOf(tool) === entry,
    compact,
    onPick: onToolChange,
  });

  return (
    <nav
      className={`${styles.toolRailRail} not-in-data-compact:in-data-labels:items-stretch in-data-compact:top-auto in-data-compact:inset-x-0 in-data-compact:bottom-0 in-data-compact:flex-row in-data-compact:justify-between in-data-compact:gap-0.5 in-data-compact:p-[6px_6px_calc(6px+env(safe-area-inset-bottom))] max-lg:[&_[data-labels-toggle]]:hidden`}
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
      <span className={TOOL_RULE_CLASS} aria-hidden="true" />
      {promoted && <RailButton {...buttonProps(promoted)} />}
      <Menu.Root>
        <Tooltip side="right" label="Mais ferramentas">
          <Menu.Trigger className={TOOL_BUTTON_CLASS} aria-label="Mais ferramentas">
            <IconDots aria-hidden="true" stroke={1.6} />
            <span className={TOOL_NAME_CLASS} aria-hidden="true">
              Mais
            </span>
          </Menu.Trigger>
        </Tooltip>
        <MenuPopup side={compact ? "top" : "right"} sideOffset={10}>
          {drawer.map((entry) => {
            const shown = shownTool(entry);
            const Icon = shown.icon;
            return (
              <MenuItem key={entry} onClick={() => onToolChange(shown.id)}>
                <Icon aria-hidden="true" stroke={1.6} />
                {entryLabel(entry)}
                <kbd>{shown.shortcut}</kbd>
              </MenuItem>
            );
          })}
          {drawer.length > 0 && <MenuSeparator />}
          <MenuItem onClick={onCustomize}>
            <IconAdjustmentsHorizontal aria-hidden="true" stroke={1.6} />
            Arrumar trilho e painéis
          </MenuItem>
        </MenuPopup>
      </Menu.Root>
      <span className={TOOL_RULE_CLASS} data-labels-toggle aria-hidden="true" />
      <button
        type="button"
        className={TOOL_BUTTON_CLASS}
        aria-label={labels ? "Recolher nomes das ferramentas" : "Mostrar nomes das ferramentas"}
        data-labels-toggle
        onClick={() => setButtonLabels(!labels)}
      >
        <LabelsIcon aria-hidden="true" stroke={1.6} />
        <span className={TOOL_NAME_CLASS} aria-hidden="true">
          Recolher ferramentas
        </span>
      </button>
    </nav>
  );
}
