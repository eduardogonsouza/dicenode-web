import {
  IconAdjustmentsHorizontal,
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
import { useState, type ReactNode } from "react";
import { PointerSortableArea } from "@/components/SortableArea";
import { Tooltip } from "@/components/Tooltip";
import { MenuItem, MenuPopup, MenuSeparator } from "@/components/Menu";
import { useMediaQuery } from "@/hooks/browser";
import { useCompactLayout } from "@/utils/tabletop/editor/layout";
import { localArrangement, moveWithin, setButtonLabels } from "@/utils/tabletop/editor/preferences";
import type { ToolId } from "@/types/editor";
import {
  SideTray,
  SortableTrayButton,
  TrayBox,
  TrayButton,
  TrayName,
  TrayRule,
} from "@/components/SideTray";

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
  named: boolean;
  onToolChange: (tool: ToolId) => void;
  onCustomize: () => void;
  children?: ReactNode;
}

export const TOOLS = [
  { id: "select", label: "Selecionar", shortcut: "V", icon: IconPointer },
  { id: "pan", label: "Mover o mapa", shortcut: "H", icon: IconHandStop },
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

const PHONE_COMPACT_LIMIT = 4;
const TABLET_COMPACT_LIMIT = 6;

const COMPACT_LABELS: Partial<Record<ToolId, string>> = {
  select: "Seleção",
  pan: "Mover",
  draw: "Desenho",
  token: "Token",
  template: "Área",
};

function entryLabel(entry: ToolId) {
  return familyOf(entry)?.label ?? toolById(entry).label;
}

export const RAIL_ITEMS = RAIL_ENTRIES.map((entry) => ({
  id: entry,
  label: entryLabel(entry),
  icon: toolById(entry).icon,
}));

export function ToolRail({ tool, named, onToolChange, onCustomize, children }: ToolRailProps) {
  const arrangement = railArrangement.useArrangement();
  const compact = useCompactLayout();
  const phone = useMediaQuery("(max-width: 560px)");
  const narrow = useMediaQuery("(max-width: 374px)");
  const compactLimit = narrow ? 3 : phone ? PHONE_COMPACT_LIMIT : TABLET_COMPACT_LIMIT;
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
  const buttonProps = (entry: ToolId) => {
    const shown = shownTool(entry);
    const family = familyOf(entry);
    return {
      side: "left" as const,
      icon: shown.icon,
      label: entryLabel(entry),
      name: compact ? (COMPACT_LABELS[entry] ?? entryLabel(entry)) : entryLabel(entry),
      tooltip: (
        <>
          {family ? `${family.label}: ${shown.label}` : shown.label}
          <kbd>{shown.shortcut}</kbd>
        </>
      ),
      pressed: entryOf(tool) === entry,
      shortcuts: (family?.tools ?? [entry]).map((member) => toolById(member).shortcut).join(" "),
      onClick: () => onToolChange(shown.id),
    };
  };

  return (
    <SideTray
      label="Ferramentas"
      namesOf="das ferramentas"
      side="left"
      named={named}
      onNamedChange={setButtonLabels}
      bottomWhenCompact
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
          <SortableTrayButton key={entry} sortId={entry} index={index} {...buttonProps(entry)} />
        ))}
      </PointerSortableArea>
      <TrayRule />
      {promoted && <TrayButton {...buttonProps(promoted)} />}
      <Menu.Root>
        <Tooltip side="right" label="Mais ferramentas">
          <TrayBox as={Menu.Trigger} aria-label="Mais ferramentas">
            <IconDots aria-hidden="true" stroke={1.6} />
            <TrayName>Mais</TrayName>
          </TrayBox>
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
            Arrumar ferramentas e painéis
          </MenuItem>
        </MenuPopup>
      </Menu.Root>
      {children}
    </SideTray>
  );
}
