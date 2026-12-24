import {
  IconAlignCenter,
  IconAlignLeft,
  IconAlignRight,
  IconBold,
  IconCrop,
  IconFlipHorizontal,
  IconFlipVertical,
  IconFocusCentered,
  IconItalic,
  IconPhotoUp,
  IconRotateClockwise,
  IconUnderline,
} from "@tabler/icons-react";
import { Button } from "@/components/Button";
import { Select } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { FONTS } from "@/utils/forge/editor/fonts";
import { FORGE_IMAGES } from "@/utils/forge/credits";
import type { EditorCommand, ForgeImage, PropKey, SelectionInfo } from "@/types/forge";
import { ForgeEditorIcon, ForgeEditorSwatch } from "@/components/ForgeEditorParts";
import type { ComponentProps, ElementType } from "react";

const FONT_OPTIONS = FONTS.map(({ family, label }) => ({ value: family, label }));

const BLEND_OPTIONS = [
  { value: "source-over", label: "Normal" },
  { value: "multiply", label: "Multiplicar" },
  { value: "screen", label: "Tela" },
  { value: "overlay", label: "Sobrepor" },
  { value: "darken", label: "Escurecer" },
  { value: "lighten", label: "Clarear" },
  { value: "color-burn", label: "Superexposição de cor" },
  { value: "difference", label: "Diferença" },
];

interface PropsPanelProps {
  selection: SelectionInfo | null;
  docName: string;
  doc: { w: number; h: number };
  layerCount: number;
  images: readonly ForgeImage[];
  onProp: (prop: PropKey, value: number | string | boolean, label?: string) => void;
  onLive: (prop: PropKey, value: number) => void;
  onCommitSoon: (label: string) => void;
  onCommand: (id: EditorCommand) => void;
  onReplaceImage: () => void;
}

export function PropsPanel({
  selection,
  docName,
  doc,
  layerCount,
  images,
  onProp,
  onLive,
  onCommitSoon,
  onCommand,
  onReplaceImage,
}: PropsPanelProps) {
  if (!selection) {
    return (
      <>
        <h2 className="mb-2.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
          Propriedades
        </h2>
        <dl className="grid [grid-template-columns:auto_1fr] gap-[6px_12px] mb-3.5 [font:400_var(--text-sm)/1.4_var(--font-sans)] [&_dt]:[font:600_var(--text-xs)/1.4_var(--font-sans)] [&_dt]:text-muted [&_dd]:min-w-0 [&_dd]:wrap-anywhere [&_dd]:text-text [&_a]:underline [&_a]:[text-underline-offset:2px]">
          <dt>Documento</dt>
          <dd>{docName}</dd>
          <dt>Tamanho</dt>
          <dd>
            {doc.w} × {doc.h} px
          </dd>
          <dt>Camadas</dt>
          <dd>{layerCount}</dd>
          {images.map((image) => (
            <div key={image} className="contents">
              <dt>Fonte</dt>
              <dd>
                <a href={FORGE_IMAGES[image].page} target="_blank" rel="noreferrer">
                  Wikimedia Commons
                </a>{" "}
                · {FORGE_IMAGES[image].license}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button tone="secondary" onClick={() => onCommand("crop")}>
            <IconCrop aria-hidden="true" />
            Recortar
          </Button>
          <Button tone="secondary" onClick={() => onCommand("fit")}>
            Ajustar à tela
          </Button>
        </div>
        <p className="[font:400_var(--text-sm)/1.5_var(--font-sans)] text-muted">
          Escolha uma camada no documento ou na lista para ver as propriedades dela.
        </p>
      </>
    );
  }

  const single = selection.kind !== "multiple";
  const isText = selection.kind === "text";
  const isImage = selection.kind === "image";
  const hasFill = single && !isImage && selection.kind !== "line" && selection.kind !== "path";
  const hasStroke = single && !isImage && !isText;
  const number = (
    prop: PropKey,
    label: string,
    value: number,
    extra: { min?: number; max?: number; step?: number } = {},
  ) => (
    <ForgeEditorProp as="label">
      {label}
      <NumberField value={value} onCommit={(next) => onProp(prop, next)} {...extra} />
    </ForgeEditorProp>
  );

  return (
    <>
      <h2 className="mb-2.5 [font:600_var(--text-xs)/1.2_var(--font-sans)] text-muted">
        Propriedades
      </h2>
      <div className="grid [grid-template-columns:1fr_1fr] gap-2.5">
        {number("left", "X", selection.left)}
        {number("top", "Y", selection.top)}
        {number("w", "Largura", selection.width, { min: 1 })}
        {!isText && number("h", "Altura", selection.height, { min: 1 })}
        {number("angle", "Rotação", selection.angle)}
        <ForgeEditorProp as="label">
          Mesclagem
          <Select
            compact
            options={BLEND_OPTIONS}
            value={selection.blend}
            onChange={(event) => onProp("blend", event.currentTarget.value)}
          />
        </ForgeEditorProp>
        <ForgeEditorProp as="label" data-wide="">
          Opacidade
          <span className="flex flex-wrap items-center gap-1.5">
            <input
              type="range"
              min={0}
              max={100}
              value={selection.opacity}
              onChange={(event) => {
                onLive("opacity", Number(event.currentTarget.value));
                onCommitSoon("Mudar propriedade");
              }}
            />
            <output>{selection.opacity}%</output>
          </span>
        </ForgeEditorProp>
        {hasFill && (
          <ForgeEditorProp data-wide="">
            {isText ? "Cor do texto" : "Preenchimento"}
            <span className="flex flex-wrap items-center gap-1.5">
              <ForgeEditorSwatch>
                <input
                  type="color"
                  aria-label={isText ? "Cor do texto" : "Cor de preenchimento"}
                  value={selection.fill ?? "#000000"}
                  onChange={(event) => {
                    onProp("fill", event.currentTarget.value, "");
                    onCommitSoon("Mudar propriedade");
                  }}
                />
              </ForgeEditorSwatch>
              {!isText && (
                <label className="flex items-center gap-1.5 [font:500_var(--text-sm)/1_var(--font-sans)] text-text cursor-pointer [&_input]:[accent-color:var(--brand)]">
                  <input
                    type="checkbox"
                    checked={!selection.fill}
                    onChange={(event) => onProp("noFill", event.currentTarget.checked)}
                  />
                  Sem preenchimento
                </label>
              )}
            </span>
          </ForgeEditorProp>
        )}
        {hasStroke && (
          <ForgeEditorProp data-wide="">
            Contorno
            <span className="flex flex-wrap items-center gap-1.5">
              <ForgeEditorSwatch>
                <input
                  type="color"
                  aria-label="Cor do contorno"
                  value={selection.stroke ?? "#000000"}
                  onChange={(event) => {
                    onProp("stroke", event.currentTarget.value, "");
                    onCommitSoon("Mudar propriedade");
                  }}
                />
              </ForgeEditorSwatch>
              <NumberField
                className="w-16"
                aria-label="Espessura do contorno"
                value={selection.strokeWidth}
                min={0}
                max={200}
                onCommit={(next) => onProp("strokeWidth", next)}
              />
            </span>
          </ForgeEditorProp>
        )}
        {isText && (
          <>
            <ForgeEditorProp as="label" data-wide="">
              Fonte
              <Select
                compact
                options={FONT_OPTIONS}
                value={selection.fontFamily ?? ""}
                onChange={(event) => onProp("fontFamily", event.currentTarget.value)}
              />
            </ForgeEditorProp>
            {number("fontSize", "Tamanho", selection.fontSize, { min: 4, max: 600 })}
            {number("lineHeight", "Entrelinha", selection.lineHeight, {
              min: 0.5,
              max: 4,
              step: 0.05,
            })}
            <ForgeEditorProp data-wide="">
              Estilo e alinhamento
              <span className="flex flex-wrap items-center gap-1.5">
                <ForgeEditorIcon
                  label="Negrito"
                  aria-pressed={selection.bold}
                  onClick={() => onProp("bold", !selection.bold, "Estilo do texto")}
                >
                  <IconBold aria-hidden="true" />
                </ForgeEditorIcon>
                <ForgeEditorIcon
                  label="Itálico"
                  aria-pressed={selection.italic}
                  onClick={() => onProp("italic", !selection.italic, "Estilo do texto")}
                >
                  <IconItalic aria-hidden="true" />
                </ForgeEditorIcon>
                <ForgeEditorIcon
                  label="Sublinhado"
                  aria-pressed={selection.underline}
                  onClick={() => onProp("underline", !selection.underline, "Estilo do texto")}
                >
                  <IconUnderline aria-hidden="true" />
                </ForgeEditorIcon>
                <span className="flex-none self-center w-[1px] h-5.5 bg-line" aria-hidden="true" />
                <ForgeEditorIcon
                  label="Alinhar à esquerda"
                  aria-pressed={selection.align === "left"}
                  onClick={() => onProp("align", "left", "Alinhar texto")}
                >
                  <IconAlignLeft aria-hidden="true" />
                </ForgeEditorIcon>
                <ForgeEditorIcon
                  label="Centralizar texto"
                  aria-pressed={selection.align === "center"}
                  onClick={() => onProp("align", "center", "Alinhar texto")}
                >
                  <IconAlignCenter aria-hidden="true" />
                </ForgeEditorIcon>
                <ForgeEditorIcon
                  label="Alinhar à direita"
                  aria-pressed={selection.align === "right"}
                  onClick={() => onProp("align", "right", "Alinhar texto")}
                >
                  <IconAlignRight aria-hidden="true" />
                </ForgeEditorIcon>
              </span>
            </ForgeEditorProp>
          </>
        )}
        {isImage && (
          <ForgeEditorProp data-wide="">
            <Button tone="secondary" onClick={onReplaceImage}>
              <IconPhotoUp aria-hidden="true" />
              Substituir imagem…
            </Button>
          </ForgeEditorProp>
        )}
        <ForgeEditorProp data-wide="">
          Transformar
          <span className="flex flex-wrap items-center gap-1.5">
            <ForgeEditorIcon label="Espelhar na horizontal" onClick={() => onCommand("flipH")}>
              <IconFlipVertical aria-hidden="true" />
            </ForgeEditorIcon>
            <ForgeEditorIcon label="Espelhar na vertical" onClick={() => onCommand("flipV")}>
              <IconFlipHorizontal aria-hidden="true" />
            </ForgeEditorIcon>
            <ForgeEditorIcon label="Girar 90 graus" onClick={() => onCommand("rotate90")}>
              <IconRotateClockwise aria-hidden="true" />
            </ForgeEditorIcon>
            <ForgeEditorIcon label="Centralizar no documento" onClick={() => onCommand("center")}>
              <IconFocusCentered aria-hidden="true" />
            </ForgeEditorIcon>
          </span>
        </ForgeEditorProp>
      </div>
    </>
  );
}

function ForgeEditorProp<T extends ElementType = "div">({
  as,
  ...props
}: { as?: T } & ComponentProps<T>) {
  const Tag: ElementType = as ?? "div";
  return (
    <Tag
      className="flex flex-col gap-1 min-w-0 [font:500_var(--text-xs)/1.2_var(--font-sans)] text-muted data-wide:[grid-column:1/-1] [&_input[type=range]]:flex-1 [&_input[type=range]]:[accent-color:var(--brand)] [&_output]:min-w-[4ch] [&_output]:[font:700_var(--text-xs)/1_var(--font-sans)] [&_output]:text-text"
      {...props}
    />
  );
}
