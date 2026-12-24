import {
  IconBrush,
  IconChevronsLeft,
  IconChevronsRight,
  IconCircle,
  IconColorPicker,
  IconCrop,
  IconDots,
  IconEraser,
  IconHandStop,
  IconLine,
  IconPhotoPlus,
  IconPointer,
  IconSquare,
  IconTypography,
  type Icon,
} from "@tabler/icons-react";
import { Fragment, type ComponentProps } from "react";
import { Tooltip } from "@/components/Tooltip";
import { TOOLS } from "@/utils/forge/editor/tools";
import type { Ink, InkKey, ToolId } from "@/types/forge";
import { ActionMenu } from "./MenuBar";
import { ForgeEditorDark, ForgeEditorSwatch } from "@/components/ForgeEditorParts";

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

const MORE_TOOLS: ReadonlySet<ToolId> = new Set<ToolId>([
  "crop",
  "rect",
  "ellipse",
  "line",
  "picker",
]);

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
  const moreTools = TOOLS.filter(({ id }) => MORE_TOOLS.has(id));
  const hiddenTool = moreTools.find(({ id }) => id === tool);
  const MoreIcon = hiddenTool ? TOOL_ICONS[hiddenTool.id] : IconDots;

  return (
    <ForgeEditorDark
      as="nav"
      className={`absolute z-4 top-[calc(var(--bar)_+_var(--edge))] left-[var(--edge)] flex flex-col items-center gap-1 max-h-[calc(100%_-_var(--bar)_-_var(--edge)_*_2_-_34px)] p-1.5 overflow-y-auto [scrollbar-width:none] lg:in-data-tool-labels:items-stretch lg:in-data-tool-labels:w-[var(--rail)] max-md:top-auto max-md:right-(--edge) max-md:bottom-(--edge) max-md:flex-row max-md:max-h-none max-md:max-w-[calc(100%-var(--edge)*2)] max-md:overflow-x-auto`}
      aria-label="Ferramentas"
    >
      {TOOLS.map((def) => {
        const Glyph = TOOL_ICONS[def.id];
        return (
          <Fragment key={def.id}>
            {GROUP_STARTS.has(def.id) && <RailRule aria-hidden="true" />}
            <Tooltip label={`${def.label} (${def.key})`} side="right">
              <ForgeEditorTool
                type="button"
                className={`${MORE_TOOLS.has(def.id) ? "max-md:hidden" : ""}`}
                aria-pressed={tool === def.id}
                aria-label={`${def.label}, tecla ${def.key}`}
                onClick={() => onTool(def.id)}
              >
                <Glyph aria-hidden="true" />
                <ForgeEditorToolName aria-hidden="true">{def.label}</ForgeEditorToolName>
              </ForgeEditorTool>
            </Tooltip>
          </Fragment>
        );
      })}
      <RailRule aria-hidden="true" />
      <Tooltip label="Importar imagem (Ctrl O)" side="right">
        <ForgeEditorTool
          type="button"
          className={`max-md:hidden`}
          aria-label="Importar imagem"
          onClick={onImage}
        >
          <IconPhotoPlus aria-hidden="true" />
          <ForgeEditorToolName aria-hidden="true">Importar</ForgeEditorToolName>
        </ForgeEditorTool>
      </Tooltip>
      <ActionMenu
        label={hiddenTool ? `Mais ferramentas, ${hiddenTool.label} em uso` : "Mais ferramentas"}
        icon={<MoreIcon aria-hidden="true" />}
        pressed={Boolean(hiddenTool)}
        className="grid flex-none place-items-center w-10.5 h-10.5 p-0 text-muted bg-raised border border-solid border-line-strong rounded-sm cursor-pointer [transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_svg]:w-5 [&_svg]:h-5 hover:not-aria-pressed:text-text hover:not-aria-pressed:bg-hover-raised hover:not-aria-pressed:border-muted [&[aria-pressed=true]:not(:disabled)]:text-brand-ink [&[aria-pressed=true]:not(:disabled)]:bg-brand-soft [&[aria-pressed=true]:not(:disabled)]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] lg:in-data-tool-labels:flex lg:in-data-tool-labels:items-center lg:in-data-tool-labels:justify-start lg:in-data-tool-labels:gap-2.5 lg:in-data-tool-labels:w-full lg:in-data-tool-labels:h-9 lg:in-data-tool-labels:py-0 lg:in-data-tool-labels:px-2.5 md:hidden"
        entries={[
          ...moreTools.map(({ id, label }) => ({ label, onSelect: () => onTool(id) })),
          "separator",
          { label: "Importar imagem", onSelect: onImage },
        ]}
      />
      <span
        data-forge-editor-inks=""
        className="lg:in-data-tool-labels:flex lg:in-data-tool-labels:items-center lg:in-data-tool-labels:justify-center lg:in-data-tool-labels:gap-2.5 lg:in-data-tool-labels:w-full lg:in-data-tool-labels:h-auto lg:in-data-tool-labels:py-1 lg:in-data-tool-labels:px-0 relative flex-none w-10.5 h-11.5"
      >
        <ForgeEditorSwatch as="label" title="Cor">
          <input
            type="color"
            aria-label="Cor"
            value={ink.color}
            onChange={(event) => onInk("color", event.currentTarget.value)}
          />
        </ForgeEditorSwatch>
        <ForgeEditorSwatch as="label" title="Contorno">
          <input
            type="color"
            aria-label="Cor do contorno"
            value={ink.stroke}
            onChange={(event) => onInk("stroke", event.currentTarget.value)}
          />
        </ForgeEditorSwatch>
      </span>
      <span
        className="lg:in-data-tool-labels:self-center flex-none w-[60%] h-[1px] my-0.5 mx-0 bg-line max-lg:hidden"
        aria-hidden="true"
      />
      <Tooltip
        label={labels ? "Recolher nomes das ferramentas" : "Mostrar nomes das ferramentas"}
        side="right"
      >
        <button
          type="button"
          className="grid flex-none place-items-center w-10.5 h-10.5 p-0 text-muted bg-raised border border-solid border-line-strong rounded-sm cursor-pointer [transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_svg]:w-5 [&_svg]:h-5 hover:not-aria-pressed:text-text hover:not-aria-pressed:bg-hover-raised hover:not-aria-pressed:border-muted [&[aria-pressed=true]:not(:disabled)]:text-brand-ink [&[aria-pressed=true]:not(:disabled)]:bg-brand-soft [&[aria-pressed=true]:not(:disabled)]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] lg:in-data-tool-labels:flex lg:in-data-tool-labels:items-center lg:in-data-tool-labels:justify-start lg:in-data-tool-labels:gap-2.5 lg:in-data-tool-labels:w-full lg:in-data-tool-labels:h-9 lg:in-data-tool-labels:py-0 lg:in-data-tool-labels:px-2.5 max-lg:hidden"
          aria-label={labels ? "Recolher nomes das ferramentas" : "Mostrar nomes das ferramentas"}
          onClick={onToggleLabels}
        >
          <LabelsIcon aria-hidden="true" />
          <ForgeEditorToolName aria-hidden="true">Recolher nomes</ForgeEditorToolName>
        </button>
      </Tooltip>
    </ForgeEditorDark>
  );
}

function ForgeEditorTool({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={`grid flex-none place-items-center w-10.5 h-10.5 p-0 text-muted bg-raised border border-solid border-line-strong rounded-sm cursor-pointer [transition:color_var(--duration-state)_var(--ease-out),background-color_var(--duration-state)_var(--ease-out),border-color_var(--duration-state)_var(--ease-out)] [&_svg]:w-5 [&_svg]:h-5 hover:not-aria-pressed:text-text hover:not-aria-pressed:bg-hover-raised hover:not-aria-pressed:border-muted [&[aria-pressed=true]:not(:disabled)]:text-brand-ink [&[aria-pressed=true]:not(:disabled)]:bg-brand-soft [&[aria-pressed=true]:not(:disabled)]:border-brand focus-visible:[outline:2px_solid_var(--brand)] focus-visible:[outline-offset:2px] lg:in-data-tool-labels:flex lg:in-data-tool-labels:items-center lg:in-data-tool-labels:justify-start lg:in-data-tool-labels:gap-2.5 lg:in-data-tool-labels:w-full lg:in-data-tool-labels:h-9 lg:in-data-tool-labels:py-0 lg:in-data-tool-labels:px-2.5 ${className ?? ""}`}
      {...props}
    />
  );
}

function ForgeEditorToolName({ children, ...props }: ComponentProps<"span">) {
  return (
    <span
      className="hidden lg:in-data-tool-labels:inline lg:in-data-tool-labels:overflow-hidden lg:in-data-tool-labels:[font:600_var(--text-xs)/1_var(--font-sans)] lg:in-data-tool-labels:text-ellipsis lg:in-data-tool-labels:whitespace-nowrap"
      {...props}
    >
      {children}
    </span>
  );
}

function RailRule({ children, ...props }: ComponentProps<"span">) {
  return (
    <span
      className="lg:in-data-tool-labels:self-center flex-none w-[60%] h-[1px] my-0.5 mx-0 bg-line max-md:hidden"
      {...props}
    >
      {children}
    </span>
  );
}
