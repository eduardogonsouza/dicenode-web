import type { z } from "zod";
import type { forgeDocumentSchema, forgeListSchema } from "@/utils/forge/schema";
import type { forgeDesignSchema } from "@/utils/forge/design";

export type ForgeDocument = z.output<typeof forgeDocumentSchema>;
export type ForgeList = z.output<typeof forgeListSchema>;
export type ForgeKind = ForgeDocument["kind"];

export type TemplateCategory =
  | "cartas"
  | "jornais"
  | "fichas"
  | "celular"
  | "identidade"
  | "livros"
  | "papeis"
  | "placas"
  | "impressos"
  | "tecnologia"
  | "redes";

export type TemplateOrder = "categoria" | "nome";

export type DocumentOrder = "recentes" | "nome";

export interface ImageAdjust {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  blur: number;
  noise: number;
  pixelate: number;
  sepia: boolean;
  gray: boolean;
  invert: boolean;
  vintage: boolean;
}

export type AdjustKey = keyof ImageAdjust;

interface LayerBase {
  name: string;
  lock?: boolean;
  angle?: number;
  opacity?: number;
  shadow?: string;
}

export interface ImageLayer extends LayerBase {
  image: ForgeImage;
  x: number;
  y: number;
  w: number;
  h: number;
  crop?: CropInsets;
  round?: boolean;
  adj?: Partial<ImageAdjust>;
}

export interface TextLayer extends LayerBase {
  text: string;
  x: number;
  y: number;
  w: number;
  font: string;
  size: number;
  color?: string;
  weight?: number;
  italic?: boolean;
  align?: "left" | "center" | "right" | "justify-left";
  lh?: number;
  spacing?: number;
  linethrough?: boolean;
}

export interface RectLayer extends LayerBase {
  rect: {
    x: number;
    y: number;
    w: number;
    h: number;
    fill?: string;
    stroke?: string;
    sw?: number;
    rx?: number;
  };
}

export interface CircleLayer extends LayerBase {
  circle: {
    x: number;
    y: number;
    r: number;
    fill?: string;
    stroke?: string;
    sw?: number;
    dash?: number[];
  };
}

export interface LineLayer extends LayerBase {
  line: [number, number, number, number];
  stroke: string;
  sw?: number;
}

export interface PathLayer extends LayerBase {
  path: string;
  stroke: string;
  sw?: number;
  dash?: number[];
}

export type TemplateLayer =
  ImageLayer | TextLayer | RectLayer | CircleLayer | LineLayer | PathLayer;

export interface ForgeTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  w: number;
  h: number;
  layers: readonly TemplateLayer[];
}

export type ForgeImage =
  | "papel-velho"
  | "fibra"
  | "pergaminho"
  | "pautado-amassado"
  | "kraft"
  | "pasta-manila"
  | "couro"
  | "capa-couro"
  | "retrato-homem-1"
  | "retrato-homem-2"
  | "retrato-mulher-1"
  | "retrato-mulher-2"
  | "rua-neblina"
  | "casa-abandonada"
  | "cidade-noite";

export interface ForgeImageCredit {
  file: string;
  page: string;
  author: string;
  license: string;
  licenseUrl: string | null;
}

export type ForgeDesign = z.output<typeof forgeDesignSchema>;

export type SaveStatus = "new" | "saved" | "dirty" | "saving" | "error" | "conflict";

export interface SaveState {
  status: SaveStatus;
  documentId: string | null;
  revision: number | null;
  editedWhileSaving: boolean;
}

export type SaveEvent =
  | { type: "import" }
  | { type: "edit" }
  | { type: "start" }
  | { type: "success"; documentId: string; revision: number }
  | { type: "failure"; conflict: boolean }
  | { type: "loaded"; documentId: string; revision: number };

export type CropInsets = readonly [number, number, number, number];

export type ToolId =
  "select" | "hand" | "crop" | "brush" | "eraser" | "text" | "rect" | "ellipse" | "line" | "picker";

export interface Ink {
  color: string;
  stroke: string;
  strokeWidth: number;
  size: number;
  opacity: number;
  font: string;
  fontSize: number;
}

export type InkKey = keyof Ink;

export type LayerKind =
  "text" | "rect" | "ellipse" | "circle" | "line" | "path" | "image" | "other";

export interface LayerRow {
  uid: string;
  name: string;
  kind: LayerKind;
  visible: boolean;
  locked: boolean;
  selected: boolean;
}

export interface SelectionInfo {
  kind: LayerKind | "multiple";
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
  blend: string;
  fill: string | null;
  stroke: string | null;
  strokeWidth: number;
  fontFamily: string | null;
  fontSize: number;
  lineHeight: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: "left" | "center" | "right" | null;
  adj: ImageAdjust | null;
  locked: boolean;
}

export type PropKey =
  | "left"
  | "top"
  | "w"
  | "h"
  | "angle"
  | "opacity"
  | "blend"
  | "fill"
  | "noFill"
  | "stroke"
  | "strokeWidth"
  | "fontFamily"
  | "fontSize"
  | "lineHeight"
  | "bold"
  | "italic"
  | "underline"
  | "align";

export type EditorCommand =
  | "undo"
  | "redo"
  | "duplicate"
  | "remove"
  | "selectAll"
  | "deselect"
  | "crop"
  | "applyCrop"
  | "cancelCrop"
  | "rotate90"
  | "flipH"
  | "flipV"
  | "center"
  | "toFront"
  | "forward"
  | "backward"
  | "toBack"
  | "lock"
  | "visibility"
  | "newText"
  | "resetAdjust"
  | "zoomIn"
  | "zoomOut"
  | "fit"
  | "actual";

export interface EditorState {
  ready: boolean;
  tool: ToolId;
  ink: Ink;
  doc: { w: number; h: number };
  zoom: number;
  layers: LayerRow[];
  selection: SelectionInfo | null;
  history: { entries: string[]; index: number };
  cropSize: string | null;
  hint: string;
  dirtyTick: number;
  images: ForgeImage[];
}

export interface EditorLive {
  viewport: readonly [number, number, number, number, number, number];
  pointer: { x: number; y: number } | null;
  selectionBox: { left: number; top: number; right: number; bottom: number } | null;
  transforming: boolean;
}

export type EditorSource = { template: ForgeTemplate } | { design: ForgeDesign } | { image: File };
