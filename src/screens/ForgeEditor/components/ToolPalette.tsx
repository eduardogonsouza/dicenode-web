import {
  IconBrush,
  IconCircle,
  IconColorPicker,
  IconCrop,
  IconEraser,
  IconHandStop,
  IconLine,
  IconPhotoPlus,
  IconPointer,
  IconSquare,
  IconTypography,
  type Icon,
} from "@tabler/icons-react";
import { Tooltip } from "@/components/Tooltip";
import { TOOLS } from "@/utils/forge/editor/tools";
import type { Ink, InkKey, ToolId } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

export const TOOL_ICONS: Record<ToolId, Icon> = {
  select: IconPointer,
  hand: IconHandStop,
  crop: IconCrop,
  brush: IconBrush,
  eraser: IconEraser,
  text: IconTypography,
  rect: IconSquare,
  ellipse: IconCircle,
  line: IconLine,
  picker: IconColorPicker,
};

interface ToolPaletteProps {
  tool: ToolId;
  ink: Ink;
  onTool: (id: ToolId) => void;
  onInk: (key: InkKey, value: string) => void;
  onImage: () => void;
}

export function ToolPalette({ tool, ink, onTool, onInk, onImage }: ToolPaletteProps) {
  return (
    <nav
      className={`${styles.forgeEditorDark} ${styles.forgeEditorRail} max-md:top-auto max-md:right-(--edge) max-md:bottom-(--edge) max-md:flex-row max-md:max-h-none max-md:max-w-[calc(100%-var(--edge)*2)] max-md:overflow-x-auto`}
      aria-label="Ferramentas"
    >
      {TOOLS.map((def) => {
        const Glyph = TOOL_ICONS[def.id];
        return (
          <Tooltip key={def.id} label={`${def.label} (${def.key})`} side="right">
            <button
              type="button"
              className={styles.forgeEditorTool}
              aria-pressed={tool === def.id}
              aria-label={`${def.label}, tecla ${def.key}`}
              onClick={() => onTool(def.id)}
            >
              <Glyph aria-hidden="true" />
            </button>
          </Tooltip>
        );
      })}
      <span
        className={`${styles.forgeEditorRailRule} max-md:w-px max-md:h-[60%] max-md:mx-0.5`}
        aria-hidden="true"
      />
      <Tooltip label="Importar imagem (Ctrl O)" side="right">
        <button
          type="button"
          className={styles.forgeEditorTool}
          aria-label="Importar imagem"
          onClick={onImage}
        >
          <IconPhotoPlus aria-hidden="true" />
        </button>
      </Tooltip>
      <span className={styles.forgeEditorInks}>
        <label className={styles.forgeEditorSwatch} title="Cor">
          <input
            type="color"
            aria-label="Cor"
            value={ink.color}
            onChange={(event) => onInk("color", event.currentTarget.value)}
          />
        </label>
        <label className={styles.forgeEditorSwatch} title="Contorno">
          <input
            type="color"
            aria-label="Cor do contorno"
            value={ink.stroke}
            onChange={(event) => onInk("stroke", event.currentTarget.value)}
          />
        </label>
      </span>
    </nav>
  );
}
