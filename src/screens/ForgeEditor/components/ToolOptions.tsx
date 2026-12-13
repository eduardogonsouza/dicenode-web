import { IconCheck, IconCopy, IconFocusCentered, IconTrash } from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { IconButton } from "@/components/IconButton";
import { Select } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { FONTS } from "@/utils/forge/editor/fonts";
import { useEditorLive } from "@/utils/forge/editor/store";
import { toolDef } from "@/utils/forge/editor/tools";
import type { EditorEngine } from "@/utils/forge/editor/engine";
import { TOOL_ICONS } from "./ToolPalette";
import type { EditorCommand, Ink, InkKey, ToolId } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

const FONT_OPTIONS = FONTS.map(({ family, label }) => ({ value: family, label }));

const SHOWS: Record<string, readonly ToolId[]> = {
  color: ["brush", "text", "rect", "ellipse", "picker"],
  stroke: ["rect", "ellipse", "line"],
  size: ["brush", "eraser"],
  opacity: ["brush"],
  text: ["text"],
};

interface ToolOptionsProps {
  tool: ToolId;
  ink: Ink;
  cropSize: string | null;
  engine: EditorEngine;
  selectionColor: string | null;
  onInk: (key: InkKey, value: string | number) => void;
  onCommand: (id: EditorCommand) => void;
}

export function ToolOptions({
  tool,
  ink,
  cropSize,
  engine,
  selectionColor,
  onInk,
  onCommand,
}: ToolOptionsProps) {
  if (tool === "select") {
    return (
      <SelectionBar
        engine={engine}
        color={selectionColor}
        onColor={(value) => onInk("color", value)}
        onCommand={onCommand}
      />
    );
  }
  const def = toolDef(tool);
  const Glyph = TOOL_ICONS[tool];
  const shows = (key: string) => SHOWS[key]?.includes(tool) ?? false;
  return (
    <div className={`${styles.forgeEditorOptions} max-md:inset-x-(--edge)`}>
      <div
        className={styles.forgeEditorOptionsStrip}
        role="toolbar"
        aria-label="Opções da ferramenta"
      >
        <span className={styles.forgeEditorOptionsTool}>
          <Glyph aria-hidden="true" />
          <span className={`${styles.forgeEditorOptionLabel} max-lg:sr-only`}>{def.label}</span>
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
            <Button tone="primary" title="Aplicar recorte" onClick={() => onCommand("applyCrop")}>
              <IconCheck aria-hidden="true" />
              <span className={`${styles.forgeEditorOptionLabel} max-lg:sr-only`}>
                Aplicar recorte
              </span>
            </Button>
            <Button tone="secondary" onClick={() => onCommand("cancelCrop")}>
              Cancelar
            </Button>
          </span>
        )}
        {tool === "hand" && (
          <span className={styles.forgeEditorOption}>
            <Button tone="secondary" onClick={() => onCommand("fit")}>
              Ajustar à tela
            </Button>
            <Button tone="secondary" onClick={() => onCommand("actual")}>
              Tamanho real
            </Button>
          </span>
        )}
        <span className={`${styles.forgeEditorOptionsHint} max-lg:hidden`}>{def.hint}</span>
      </div>
    </div>
  );
}

const GAP = 12;
const BAR_HEIGHT = 44;
const HALF_WIDTH = 110;
const TOP_LIMIT = 62;
const BOTTOM_LIMIT = 96;

function barPlacement(box: { left: number; top: number; right: number; bottom: number }) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const center = Math.min(
    Math.max((box.left + box.right) / 2, HALF_WIDTH + 8),
    width - HALF_WIDTH - 8,
  );
  if (box.bottom + GAP + BAR_HEIGHT <= height - BOTTOM_LIMIT)
    return { left: center, top: box.bottom + GAP, above: false };
  if (box.top - GAP - BAR_HEIGHT >= TOP_LIMIT)
    return { left: center, top: box.top - GAP, above: true };
  return { left: center, top: Math.max(box.top, TOP_LIMIT) + GAP, above: false };
}

interface SelectionBarProps {
  engine: EditorEngine;
  color: string | null;
  onColor: (value: string) => void;
  onCommand: (id: EditorCommand) => void;
}

function SelectionBar({ engine, color, onColor, onCommand }: SelectionBarProps) {
  const { selectionBox, transforming } = useEditorLive(engine);
  if (!selectionBox || transforming) return null;
  const place = barPlacement(selectionBox);
  return (
    <div
      className={styles.forgeEditorFloat}
      data-above={place.above || undefined}
      style={{ left: place.left, top: place.top }}
      role="toolbar"
      aria-label="Ações da seleção"
    >
      {color && (
        <label className={styles.forgeEditorFloatSwatch}>
          <span className={styles.forgeEditorSwatch}>
            <input
              type="color"
              aria-label="Cor"
              value={color}
              onChange={(event) => onColor(event.currentTarget.value)}
            />
          </span>
        </label>
      )}
      <IconButton
        className={styles.forgeEditorFloatButton}
        label="Duplicar (Ctrl D)"
        onClick={() => onCommand("duplicate")}
      >
        <IconCopy aria-hidden="true" />
      </IconButton>
      <IconButton
        className={styles.forgeEditorFloatButton}
        label="Centralizar no documento"
        onClick={() => onCommand("center")}
      >
        <IconFocusCentered aria-hidden="true" />
      </IconButton>
      <IconButton
        className={styles.forgeEditorFloatButton}
        label="Apagar (Del)"
        onClick={() => onCommand("remove")}
      >
        <IconTrash aria-hidden="true" />
      </IconButton>
    </div>
  );
}
