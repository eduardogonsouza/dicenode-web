import { IconCheck, IconCopy, IconFocusCentered, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { FONTS } from "@/utils/forge/editor/fonts";
import { toolDef } from "@/utils/forge/editor/tools";
import { TOOL_ICONS } from "./ToolPalette";
import type { EditorCommand, Ink, InkKey, ToolId } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

const FONT_OPTIONS = FONTS.map(({ family, label }) => ({ value: family, label }));

const SHOWS: Record<string, readonly ToolId[]> = {
  color: ["brush", "text", "rect", "ellipse", "select", "picker"],
  stroke: ["rect", "ellipse", "line"],
  size: ["brush", "eraser"],
  opacity: ["brush"],
  text: ["text"],
};

interface ToolOptionsProps {
  tool: ToolId;
  ink: Ink;
  cropSize: string | null;
  hasSelection: boolean;
  onInk: (key: InkKey, value: string | number) => void;
  onCommand: (id: EditorCommand) => void;
}

export function ToolOptions({
  tool,
  ink,
  cropSize,
  hasSelection,
  onInk,
  onCommand,
}: ToolOptionsProps) {
  const def = toolDef(tool);
  const Glyph = TOOL_ICONS[tool];
  const shows = (key: string) => SHOWS[key]?.includes(tool) ?? false;
  return (
    <div className={styles.forgeEditorOptions}>
      <div
        className={styles.forgeEditorOptionsStrip}
        role="toolbar"
        aria-label="Opções da ferramenta"
      >
        <span className={styles.forgeEditorOptionsTool}>
          <Glyph aria-hidden="true" />
          {def.label}
        </span>
        <span className={styles.forgeEditorOptionsRule} aria-hidden="true" />
        {shows("color") && (
          <label className={styles.forgeEditorOption}>
            Cor
            <span className={styles.forgeEditorSwatch}>
              <input
                type="color"
                aria-label="Cor"
                value={ink.color}
                onChange={(event) => onInk("color", event.currentTarget.value)}
              />
            </span>
          </label>
        )}
        {shows("stroke") && (
          <>
            <label className={styles.forgeEditorOption}>
              Contorno
              <span className={styles.forgeEditorSwatch}>
                <input
                  type="color"
                  aria-label="Cor do contorno"
                  value={ink.stroke}
                  onChange={(event) => onInk("stroke", event.currentTarget.value)}
                />
              </span>
            </label>
            <label className={styles.forgeEditorOption}>
              Espessura
              <NumberField
                className={styles.forgeEditorOptionNumber}
                aria-label="Espessura do contorno"
                value={ink.strokeWidth}
                min={0}
                max={80}
                onCommit={(value) => onInk("strokeWidth", value)}
              />
            </label>
          </>
        )}
        {shows("size") && (
          <label className={styles.forgeEditorOption}>
            Tamanho
            <input
              type="range"
              min={1}
              max={160}
              aria-label="Tamanho do pincel"
              value={ink.size}
              onChange={(event) => onInk("size", Number(event.currentTarget.value))}
            />
            <output>{ink.size}</output>
          </label>
        )}
        {shows("opacity") && (
          <label className={styles.forgeEditorOption}>
            Opacidade
            <input
              type="range"
              min={5}
              max={100}
              aria-label="Opacidade do pincel"
              value={ink.opacity}
              onChange={(event) => onInk("opacity", Number(event.currentTarget.value))}
            />
            <output>{ink.opacity}%</output>
          </label>
        )}
        {shows("text") && (
          <>
            <label className={styles.forgeEditorOption}>
              Fonte
              <Select
                compact
                className={styles.forgeEditorOptionFont}
                aria-label="Fonte do texto"
                options={FONT_OPTIONS}
                value={ink.font}
                onChange={(event) => onInk("font", event.currentTarget.value)}
              />
            </label>
            <label className={styles.forgeEditorOption}>
              Tamanho
              <NumberField
                className={styles.forgeEditorOptionNumber}
                aria-label="Tamanho da fonte"
                value={ink.fontSize}
                min={6}
                max={400}
                onCommit={(value) => onInk("fontSize", value)}
              />
            </label>
          </>
        )}
        {tool === "crop" && (
          <span className={styles.forgeEditorOption}>
            <output>{cropSize}</output>
            <Button tone="ink" onClick={() => onCommand("applyCrop")}>
              <IconCheck aria-hidden="true" />
              Aplicar recorte
            </Button>
            <Button tone="outline" onClick={() => onCommand("cancelCrop")}>
              Cancelar
            </Button>
          </span>
        )}
        {tool === "hand" && (
          <span className={styles.forgeEditorOption}>
            <Button tone="outline" onClick={() => onCommand("fit")}>
              Ajustar à tela
            </Button>
            <Button tone="outline" onClick={() => onCommand("actual")}>
              Tamanho real
            </Button>
          </span>
        )}
        {tool === "select" && (
          <span className={styles.forgeEditorOption}>
            <Button tone="outline" disabled={!hasSelection} onClick={() => onCommand("duplicate")}>
              <IconCopy aria-hidden="true" />
              Duplicar
            </Button>
            <Button tone="outline" disabled={!hasSelection} onClick={() => onCommand("center")}>
              <IconFocusCentered aria-hidden="true" />
              Centralizar
            </Button>
            <Button tone="outline" disabled={!hasSelection} onClick={() => onCommand("remove")}>
              <IconTrash aria-hidden="true" />
              Apagar
            </Button>
          </span>
        )}
        <span className={styles.forgeEditorOptionsHint}>{def.hint}</span>
      </div>
    </div>
  );
}
