import {
  IconBrush,
  IconChevronsLeft,
  IconChevronsRight,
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
import { Fragment } from "react";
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

const GROUP_STARTS = new Set<ToolId>(["brush", "text", "picker"]);

interface ToolPaletteProps {
  tool: ToolId;
  ink: Ink;
  labels: boolean;
  onToggleLabels: () => void;
  onTool: (id: ToolId) => void;
  onInk: (key: InkKey, value: string) => void;
  onImage: () => void;
}

export function ToolPalette({
  tool,
  ink,
  labels,
  onToggleLabels,
  onTool,
  onInk,
  onImage,
}: ToolPaletteProps) {
  const LabelsIcon = labels ? IconChevronsLeft : IconChevronsRight;
  const ruleClass = `${styles.forgeEditorRailRule} max-md:w-px max-md:h-[60%] max-md:mx-0.5`;

  return (
    <nav
      className={`${styles.forgeEditorDark} ${styles.forgeEditorRail} max-md:top-auto max-md:right-(--edge) max-md:bottom-(--edge) max-md:flex-row max-md:max-h-none max-md:max-w-[calc(100%-var(--edge)*2)] max-md:overflow-x-auto max-md:pr-8 max-md:[mask-image:linear-gradient(to_left,transparent,#000_32px)]`}
      aria-label="Ferramentas"
    >
      {TOOLS.map((def) => {
        const Glyph = TOOL_ICONS[def.id];
        return (
          <Fragment key={def.id}>
            {GROUP_STARTS.has(def.id) && <span className={ruleClass} aria-hidden="true" />}
            <Tooltip label={`${def.label} (${def.key})`} side="right">
              <button
                type="button"
                className={styles.forgeEditorTool}
                aria-pressed={tool === def.id}
                aria-label={`${def.label}, tecla ${def.key}`}
                onClick={() => onTool(def.id)}
              >
                <Glyph aria-hidden="true" />
                <span className={styles.forgeEditorToolName} aria-hidden="true">
                  {def.label}
                </span>
              </button>
            </Tooltip>
          </Fragment>
        );
      })}
      <span className={ruleClass} aria-hidden="true" />
      <Tooltip label="Importar imagem (Ctrl O)" side="right">
        <button
          type="button"
          className={styles.forgeEditorTool}
          aria-label="Importar imagem"
          onClick={onImage}
        >
          <IconPhotoPlus aria-hidden="true" />
          <span className={styles.forgeEditorToolName} aria-hidden="true">
            Importar
          </span>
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
      <span className={`${ruleClass} max-lg:hidden`} aria-hidden="true" />
      <Tooltip
        label={labels ? "Recolher nomes das ferramentas" : "Mostrar nomes das ferramentas"}
        side="right"
      >
        <button
          type="button"
          className={`${styles.forgeEditorTool} max-lg:hidden`}
          aria-label={labels ? "Recolher nomes das ferramentas" : "Mostrar nomes das ferramentas"}
          onClick={onToggleLabels}
        >
          <LabelsIcon aria-hidden="true" />
          <span className={styles.forgeEditorToolName} aria-hidden="true">
            Recolher nomes
          </span>
        </button>
      </Tooltip>
    </nav>
  );
}
