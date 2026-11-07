import {
  CloudFog,
  Cone,
  DoorClosed,
  Hand,
  MousePointer2,
  Pencil,
  Ruler,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Tooltip } from "@/components/Tooltip";
import type { ToolId } from "@/types/editor";
import styles from "./ToolRail.module.css";

interface ToolDefinition {
  id: ToolId;
  label: string;
  shortcut: string;
  icon: LucideIcon;
}

export const TOOLS: readonly ToolDefinition[] = [
  { id: "select", label: "Selecionar", shortcut: "V", icon: MousePointer2 },
  { id: "pan", label: "Mover a vista", shortcut: "H", icon: Hand },
  { id: "token", label: "Colocar token", shortcut: "T", icon: UserRound },
  { id: "fog", label: "Névoa", shortcut: "F", icon: CloudFog },
  { id: "draw", label: "Lápis", shortcut: "P", icon: Pencil },
  { id: "measure", label: "Medir", shortcut: "M", icon: Ruler },
  { id: "door", label: "Porta", shortcut: "J", icon: DoorClosed },
  { id: "template", label: "Área de efeito", shortcut: "E", icon: Cone },
];

interface ToolRailProps {
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
}

export function ToolRail({ tool, onToolChange }: ToolRailProps) {
  return (
    <nav className={styles.rail} aria-label="Ferramentas">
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
            className={styles.tool}
            aria-label={label}
            aria-pressed={tool === id}
            aria-keyshortcuts={shortcut}
            onClick={() => onToolChange(id)}
          >
            <Icon aria-hidden="true" strokeWidth={1.6} />
            <span className={styles.key} aria-hidden="true">
              {shortcut}
            </span>
          </button>
        </Tooltip>
      ))}
    </nav>
  );
}
