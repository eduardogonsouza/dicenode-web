import {
  IconCloudFog,
  IconCone,
  IconDoor,
  IconHandStop,
  IconMapPin,
  IconPencil,
  IconPointer,
  IconRuler2,
  IconUser,
  type TablerIcon,
} from "@tabler/icons-react";
import { Tooltip } from "@/components/Tooltip";
import type { ToolId } from "@/types/editor";
import styles from "@/styles/tabletop.module.scss";

interface ToolDefinition {
  id: ToolId;
  label: string;
  shortcut: string;
  icon: TablerIcon;
}

export const TOOLS: readonly ToolDefinition[] = [
  { id: "select", label: "Selecionar", shortcut: "V", icon: IconPointer },
  { id: "pan", label: "Mover a vista", shortcut: "H", icon: IconHandStop },
  { id: "token", label: "Colocar token", shortcut: "T", icon: IconUser },
  { id: "fog", label: "Névoa", shortcut: "F", icon: IconCloudFog },
  { id: "draw", label: "Lápis", shortcut: "P", icon: IconPencil },
  { id: "measure", label: "Medir", shortcut: "M", icon: IconRuler2 },
  { id: "door", label: "Porta", shortcut: "J", icon: IconDoor },
  { id: "template", label: "Área de efeito", shortcut: "E", icon: IconCone },
  { id: "stamp", label: "Marcar", shortcut: "I", icon: IconMapPin },
];

interface ToolRailProps {
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
}

export function ToolRail({ tool, onToolChange }: ToolRailProps) {
  return (
    <nav className={styles.toolRailRail} aria-label="Ferramentas">
      {TOOLS.map(({ id, label, shortcut, icon: Icon }) => (
        <Tooltip
          key={id}
          side="right"
          label={
            <>
              {label}
              <kbd>{shortcut}</kbd>
            </>
          }
        >
          <button
            type="button"
            className={styles.toolRailTool}
            aria-label={label}
            aria-pressed={tool === id}
            aria-keyshortcuts={shortcut}
            onClick={() => onToolChange(id)}
          >
            <Icon aria-hidden="true" stroke={1.6} />
            <span className={styles.toolRailKey} aria-hidden="true">
              {shortcut}
            </span>
          </button>
        </Tooltip>
      ))}
    </nav>
  );
}
