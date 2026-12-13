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
import { IconButton } from "@/components/IconButton";
import { Select } from "@/components/FormControls";
import { NumberField } from "@/components/NumberField";
import { FONTS } from "@/utils/forge/editor/fonts";
import { FORGE_IMAGES } from "@/utils/forge/credits";
import type { EditorCommand, ForgeImage, PropKey, SelectionInfo } from "@/types/forge";
import styles from "@/styles/forgeEditor.module.scss";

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
        <h2 className={styles.forgeEditorPanelTitle}>Propriedades</h2>
        <dl className={styles.forgeEditorFacts}>
          <dt>Documento</dt>
          <dd>{docName}</dd>
          <dt>Tamanho</dt>
          <dd>
            {doc.w} × {doc.h} px
          </dd>
          <dt>Camadas</dt>
          <dd>{layerCount}</dd>
          {images.map((image) => (
            <div key={image} className={styles.forgeEditorFactsRow}>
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
        <div className={styles.forgeEditorPropRow}>
          <Button tone="secondary" onClick={() => onCommand("crop")}>
            <IconCrop aria-hidden="true" />
            Recortar
          </Button>
          <Button tone="secondary" onClick={() => onCommand("fit")}>
            Ajustar à tela
          </Button>
        </div>
        <p className={styles.forgeEditorEmpty}>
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
    <label className={styles.forgeEditorProp}>
      {label}
      <NumberField value={value} onCommit={(next) => onProp(prop, next)} {...extra} />
    </label>
  );

  return (
    <>
      <h2 className={styles.forgeEditorPanelTitle}>Propriedades</h2>
      <div className={styles.forgeEditorProps}>
        {number("left", "X", selection.left)}
        {number("top", "Y", selection.top)}
        {number("w", "Largura", selection.width, { min: 1 })}
        {!isText && number("h", "Altura", selection.height, { min: 1 })}
        {number("angle", "Rotação", selection.angle)}
        <label className={styles.forgeEditorProp}>
          Mesclagem
          <Select
            compact
            options={BLEND_OPTIONS}
            value={selection.blend}
            onChange={(event) => onProp("blend", event.currentTarget.value)}
          />
        </label>
        <label className={styles.forgeEditorProp} data-wide="">
          Opacidade
          <span className={styles.forgeEditorPropRow}>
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
        </label>
        {hasFill && (
          <div className={styles.forgeEditorProp} data-wide="">
            {isText ? "Cor do texto" : "Preenchimento"}
            <span className={styles.forgeEditorPropRow}>
              <span className={styles.forgeEditorSwatch}>
                <input
                  type="color"
                  aria-label={isText ? "Cor do texto" : "Cor de preenchimento"}
                  value={selection.fill ?? "#000000"}
                  onChange={(event) => {
                    onProp("fill", event.currentTarget.value, "");
                    onCommitSoon("Mudar propriedade");
                  }}
                />
              </span>
              {!isText && (
                <label className={styles.forgeEditorCheck}>
                  <input
                    type="checkbox"
                    checked={!selection.fill}
                    onChange={(event) => onProp("noFill", event.currentTarget.checked)}
                  />
                  Sem preenchimento
                </label>
              )}
            </span>
          </div>
        )}
        {hasStroke && (
          <div className={styles.forgeEditorProp} data-wide="">
            Contorno
            <span className={styles.forgeEditorPropRow}>
              <span className={styles.forgeEditorSwatch}>
                <input
                  type="color"
                  aria-label="Cor do contorno"
                  value={selection.stroke ?? "#000000"}
                  onChange={(event) => {
                    onProp("stroke", event.currentTarget.value, "");
                    onCommitSoon("Mudar propriedade");
                  }}
                />
              </span>
              <NumberField
                className={styles.forgeEditorOptionNumber}
                aria-label="Espessura do contorno"
                value={selection.strokeWidth}
                min={0}
                max={200}
                onCommit={(next) => onProp("strokeWidth", next)}
              />
            </span>
          </div>
        )}
        {isText && (
          <>
            <label className={styles.forgeEditorProp} data-wide="">
              Fonte
              <Select
                compact
                options={FONT_OPTIONS}
                value={selection.fontFamily ?? ""}
                onChange={(event) => onProp("fontFamily", event.currentTarget.value)}
              />
            </label>
            {number("fontSize", "Tamanho", selection.fontSize, { min: 4, max: 600 })}
            {number("lineHeight", "Entrelinha", selection.lineHeight, {
              min: 0.5,
              max: 4,
              step: 0.05,
            })}
            <div className={styles.forgeEditorProp} data-wide="">
              Estilo e alinhamento
              <span className={styles.forgeEditorPropRow}>
                <IconButton
                  className={styles.forgeEditorIcon}
                  label="Negrito"
                  aria-pressed={selection.bold}
                  onClick={() => onProp("bold", !selection.bold, "Estilo do texto")}
                >
                  <IconBold aria-hidden="true" />
                </IconButton>
                <IconButton
                  className={styles.forgeEditorIcon}
                  label="Itálico"
                  aria-pressed={selection.italic}
                  onClick={() => onProp("italic", !selection.italic, "Estilo do texto")}
                >
                  <IconItalic aria-hidden="true" />
                </IconButton>
                <IconButton
                  className={styles.forgeEditorIcon}
                  label="Sublinhado"
                  aria-pressed={selection.underline}
                  onClick={() => onProp("underline", !selection.underline, "Estilo do texto")}
                >
                  <IconUnderline aria-hidden="true" />
                </IconButton>
                <span className={styles.forgeEditorRule} aria-hidden="true" />
                <IconButton
                  className={styles.forgeEditorIcon}
                  label="Alinhar à esquerda"
                  aria-pressed={selection.align === "left"}
                  onClick={() => onProp("align", "left", "Alinhar texto")}
                >
                  <IconAlignLeft aria-hidden="true" />
                </IconButton>
                <IconButton
                  className={styles.forgeEditorIcon}
                  label="Centralizar texto"
                  aria-pressed={selection.align === "center"}
                  onClick={() => onProp("align", "center", "Alinhar texto")}
                >
                  <IconAlignCenter aria-hidden="true" />
                </IconButton>
                <IconButton
                  className={styles.forgeEditorIcon}
                  label="Alinhar à direita"
                  aria-pressed={selection.align === "right"}
                  onClick={() => onProp("align", "right", "Alinhar texto")}
                >
                  <IconAlignRight aria-hidden="true" />
                </IconButton>
              </span>
            </div>
          </>
        )}
        {isImage && (
          <div className={styles.forgeEditorProp} data-wide="">
            <Button tone="secondary" onClick={onReplaceImage}>
              <IconPhotoUp aria-hidden="true" />
              Substituir imagem…
            </Button>
          </div>
        )}
        <div className={styles.forgeEditorProp} data-wide="">
          Transformar
          <span className={styles.forgeEditorPropRow}>
            <IconButton
              className={styles.forgeEditorIcon}
              label="Espelhar na horizontal"
              onClick={() => onCommand("flipH")}
            >
              <IconFlipVertical aria-hidden="true" />
            </IconButton>
            <IconButton
              className={styles.forgeEditorIcon}
              label="Espelhar na vertical"
              onClick={() => onCommand("flipV")}
            >
              <IconFlipHorizontal aria-hidden="true" />
            </IconButton>
            <IconButton
              className={styles.forgeEditorIcon}
              label="Girar 90 graus"
              onClick={() => onCommand("rotate90")}
            >
              <IconRotateClockwise aria-hidden="true" />
            </IconButton>
            <IconButton
              className={styles.forgeEditorIcon}
              label="Centralizar no documento"
              onClick={() => onCommand("center")}
            >
              <IconFocusCentered aria-hidden="true" />
            </IconButton>
          </span>
        </div>
      </div>
    </>
  );
}
