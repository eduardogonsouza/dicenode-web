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
import { ForgeEditorSwatch } from "@/components/ForgeEditorParts";
import type { ComponentProps, ElementType } from "react";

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
  bottomLimit?: number;
}

export function ToolOptions({
  bottomLimit = 96,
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
        bottomLimit={bottomLimit}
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
    <div className="absolute z-4 top-[calc(var(--bar)_+_var(--edge))] left-[calc(var(--rail)_+_var(--edge)_*_2)] right-[calc(var(--panel)_+_var(--edge)_*_2)] flex justify-center pointer-events-none max-md:inset-x-(--edge) in-data-simple:inset-x-(--edge)">
      <div
        className="flex items-center gap-2 max-w-full min-h-9.5 py-1 px-2.5 overflow-x-auto [scrollbar-width:none] pointer-events-auto text-text bg-surface rounded-md [box-shadow:var(--shadow-md)]"
        role="toolbar"
        aria-label="Opções da ferramenta"
      >
        <span className="flex flex-none items-center gap-1.5 [font:600_var(--text-xs)/1_var(--font-sans)] [&_svg]:w-4 [&_svg]:h-4">
          <Glyph aria-hidden="true" />
          <span className="max-lg:sr-only">{def.label}</span>
        </span>
        <span className="flex-none self-stretch w-[1px] my-0.5 mx-0 bg-line" aria-hidden="true" />
        {shows("color") && (
          <ForgeEditorOption>
            Cor
            <ForgeEditorSwatch>
              <input
                type="color"
                aria-label="Cor"
                value={ink.color}
                onChange={(event) => onInk("color", event.currentTarget.value)}
              />
            </ForgeEditorSwatch>
          </ForgeEditorOption>
        )}
        {shows("stroke") && (
          <>
            <ForgeEditorOption>
              Contorno
              <ForgeEditorSwatch>
                <input
                  type="color"
                  aria-label="Cor do contorno"
                  value={ink.stroke}
                  onChange={(event) => onInk("stroke", event.currentTarget.value)}
                />
              </ForgeEditorSwatch>
            </ForgeEditorOption>
            <ForgeEditorOption>
              Espessura
              <NumberField
                className="w-16"
                aria-label="Espessura do contorno"
                value={ink.strokeWidth}
                min={0}
                max={80}
                onCommit={(value) => onInk("strokeWidth", value)}
              />
            </ForgeEditorOption>
          </>
        )}
        {shows("size") && (
          <ForgeEditorOption>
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
          </ForgeEditorOption>
        )}
        {shows("opacity") && (
          <ForgeEditorOption>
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
          </ForgeEditorOption>
        )}
        {shows("text") && (
          <>
            <ForgeEditorOption>
              Fonte
              <Select
                compact
                className="w-[180px]"
                aria-label="Fonte do texto"
                options={FONT_OPTIONS}
                value={ink.font}
                onChange={(event) => onInk("font", event.currentTarget.value)}
              />
            </ForgeEditorOption>
            <ForgeEditorOption>
              Tamanho
              <NumberField
                className="w-16"
                aria-label="Tamanho da fonte"
                value={ink.fontSize}
                min={6}
                max={400}
                onCommit={(value) => onInk("fontSize", value)}
              />
            </ForgeEditorOption>
          </>
        )}
        {tool === "crop" && (
          <ForgeEditorOption as="span">
            <output>{cropSize}</output>
            <Button tone="primary" title="Aplicar recorte" onClick={() => onCommand("applyCrop")}>
              <IconCheck aria-hidden="true" />
              <span className="max-lg:sr-only">Aplicar recorte</span>
            </Button>
            <Button tone="secondary" onClick={() => onCommand("cancelCrop")}>
              Cancelar
            </Button>
          </ForgeEditorOption>
        )}
        {tool === "hand" && (
          <ForgeEditorOption as="span">
            <Button tone="secondary" onClick={() => onCommand("fit")}>
              Ajustar à tela
            </Button>
            <Button tone="secondary" onClick={() => onCommand("actual")}>
              Tamanho real
            </Button>
          </ForgeEditorOption>
        )}
        <span className="flex-auto min-w-[12ch] my-0 mx-1 overflow-hidden text-ellipsis whitespace-nowrap [font:400_var(--text-sm)/1.2_var(--font-sans)] text-muted max-lg:hidden">
          {def.hint}
        </span>
      </div>
    </div>
  );
}

const GAP = 12;
const BAR_HEIGHT = 44;
const HALF_WIDTH = 110;
const TOP_LIMIT = 62;

function barPlacement(
  box: { left: number; top: number; right: number; bottom: number },
  bottomLimit: number,
) {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const center = Math.min(
    Math.max((box.left + box.right) / 2, HALF_WIDTH + 8),
    width - HALF_WIDTH - 8,
  );
  if (box.bottom + GAP + BAR_HEIGHT <= height - bottomLimit)
    return { left: center, top: box.bottom + GAP, above: false };
  if (box.top - GAP - BAR_HEIGHT >= TOP_LIMIT)
    return { left: center, top: box.top - GAP, above: true };
  return { left: center, top: Math.max(box.top, TOP_LIMIT) + GAP, above: false };
}

interface SelectionBarProps {
  engine: EditorEngine;
  bottomLimit: number;
  color: string | null;
  onColor: (value: string) => void;
  onCommand: (id: EditorCommand) => void;
}

function SelectionBar({ engine, bottomLimit, color, onColor, onCommand }: SelectionBarProps) {
  const { selectionBox, transforming } = useEditorLive(engine);
  if (!selectionBox || transforming) return null;
  const place = barPlacement(selectionBox, bottomLimit);
  return (
    <div
      className="absolute z-4 flex items-center gap-0.5 p-1 text-text bg-surface border border-solid border-line rounded-md [box-shadow:0_8px_22px_rgba(0,0,0,0.3607843137)] [translate:-50%_0] animate-forge-editor-float-in data-above:[translate:-50%_-100%] motion-reduce:animate-none"
      data-above={place.above || undefined}
      style={{ left: place.left, top: place.top }}
      role="toolbar"
      aria-label="Ações da seleção"
    >
      {color && (
        <label data-forge-editor-float-swatch="" className="grid place-items-center w-8.5 h-8.5">
          <ForgeEditorSwatch>
            <input
              type="color"
              aria-label="Cor"
              value={color}
              onChange={(event) => onColor(event.currentTarget.value)}
            />
          </ForgeEditorSwatch>
        </label>
      )}
      <ForgeEditorFloatButton label="Duplicar (Ctrl D)" onClick={() => onCommand("duplicate")}>
        <IconCopy aria-hidden="true" />
      </ForgeEditorFloatButton>
      <ForgeEditorFloatButton label="Centralizar no documento" onClick={() => onCommand("center")}>
        <IconFocusCentered aria-hidden="true" />
      </ForgeEditorFloatButton>
      <ForgeEditorFloatButton label="Apagar (Del)" onClick={() => onCommand("remove")}>
        <IconTrash aria-hidden="true" />
      </ForgeEditorFloatButton>
    </div>
  );
}

function ForgeEditorOption<T extends ElementType = "label">({
  as,
  ...props
}: { as?: T } & ComponentProps<T>) {
  const Tag: ElementType = as ?? "label";
  return (
    <Tag
      className="flex flex-none items-center gap-1.5 whitespace-nowrap [font:500_var(--text-sm)/1_var(--font-sans)] [&_input[type=range]]:w-[110px] [&_input[type=range]]:[accent-color:var(--text)] [&_output]:min-w-[4ch] [&_output]:font-bold [&_output]:text-[length:var(--text-xs)] [&_output]:leading-none [&_output]:[font-family:var(--font-sans)] [&_output]:tabular-nums"
      {...props}
    />
  );
}

function ForgeEditorFloatButton({ children, ...props }: ComponentProps<typeof IconButton>) {
  return (
    <IconButton
      className="[--control-height:34px] text-text rounded-sm [&_svg]:w-4.5 [&_svg]:h-4.5 hover:not-disabled:[background:#000] focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:1px]"
      {...props}
    >
      {children}
    </IconButton>
  );
}
