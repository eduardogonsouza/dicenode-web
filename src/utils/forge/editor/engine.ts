import { packProject } from "../project";
import {
  ActiveSelection,
  Canvas,
  Color,
  Ellipse,
  FabricImage,
  FabricObject,
  Line,
  PencilBrush,
  Point,
  Rect,
  Textbox,
  config,
  util,
} from "fabric";
import type { TPointerEventInfo, TPointerEvent } from "fabric";
import { ADJ_DEFAULT, adjustOf, applyAdjust } from "@/utils/forge/editor/adjust";
import { cropRectArea, createCropRect, isCropRect } from "@/utils/forge/editor/crop";
import { exportDocument, renderDocumentImage } from "@/utils/forge/editor/exporting";
import { fontSpec, loadFonts } from "@/utils/forge/editor/fonts";
import { createHistory } from "@/utils/forge/editor/history";
import {
  loadImageForCanvas,
  releaseRegistry,
  resolveDesignAssets,
  uploadCanvasImage,
  type AssetRegistry,
} from "@/utils/forge/editor/images";
import {
  PROPS,
  TYPE_LABEL,
  applyLock,
  buildTemplate,
  isImage,
  isText,
  kindOf,
  newUid,
  placeTopLeft,
  textFontSpecs,
  topLeftOf,
} from "@/utils/forge/editor/layers";
import { INK_DEFAULT, toolDef } from "@/utils/forge/editor/tools";
import { cropArea, coverCrop } from "@/utils/forge/geometry";
import { MAX_DOCUMENT_SIDE, storedDesign } from "@/utils/forge/design";
import { forgeImageOfPath } from "@/utils/forge/credits";
import { wheelPixels } from "@/utils/wheel";
import type {
  AdjustKey,
  EditorCommand,
  EditorLive,
  EditorSource,
  EditorState,
  ForgeDesign,
  ForgeImage,
  Ink,
  InkKey,
  LayerRow,
  PropKey,
  SelectionInfo,
  ToolId,
} from "@/types/forge";

type Viewport = [number, number, number, number, number, number];
type Serialized = Record<string, unknown>;

export interface EditorEngine {
  subscribe(listener: () => void): () => void;
  getState(): EditorState;
  subscribeLive(listener: () => void): () => void;
  getLive(): EditorLive;
  open(source: EditorSource, templateId?: string | null): Promise<{ missing: number }>;
  command(id: EditorCommand): void;
  setTool(id: ToolId): void;
  setWriteOnClick(on: boolean): void;
  addShape(): void;
  addStamp(): Promise<void>;
  setInk(key: InkKey, value: string | number, record?: boolean): void;
  selectLayer(uid: string): void;
  toggleLayer(uid: string, flag: "visible" | "lockedLayer"): void;
  renameLayer(uid: string, name: string): void;
  setProperty(prop: PropKey, value: number | string | boolean): void;
  commitProperty(label: string): void;
  setAdjust(key: AdjustKey, value: number | boolean): void;
  jump(index: number): Promise<void>;
  replaceSelectedImage(file: File): Promise<void>;
  addImage(file: File): Promise<void>;
  currentDesign(): ForgeDesign;
  projectFile(): Promise<Blob>;
  finishEditing(): void;
  editCount(): number;
  renderImage(): Promise<Blob>;
  exportAs(format: "png" | "jpg" | "pdf", name: string): Promise<string>;
  nudge(dx: number, dy: number): void;
  setSpace(down: boolean): void;
  zoomBy(factor: number, point?: { x: number; y: number }): void;
  panBy(dx: number, dy: number): void;
  setHint(text: string): void;
  fit(): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export interface EngineOptions {
  campaignId: string;
  accent: string;
  fitInsets?: () => { top: number; right: number; bottom: number; left: number };
}

const ZOOM_MIN = 0.05;
const ZOOM_MAX = 16;
const FIT_MAX = 8;
const NUDGE_DELAY = 400;
const IMAGE_SHARE = 0.6;
const WRITE_HINT = "Clique num texto para escrever nele.";
const STAMP = { text: "CONFIDENCIAL", font: "Special Elite", color: "#8c2b22", angle: -8 };
const LOCKED_HINT =
  "Camada travada: dá para ajustar a imagem, mas não mover nem apagar. Destrave no cadeado para editar.";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const toHex = (color: unknown): string => {
  if (!color || typeof color !== "string") return "#000000";
  try {
    return `#${new Color(color).toHex().toLowerCase()}`;
  } catch {
    return "#000000";
  }
};

const withAlpha = (hex: string, alpha: number) => {
  const color = new Color(hex);
  color.setAlpha(alpha);
  return color.toRgba();
};

const nameFromFile = (file: File) => file.name.replace(/\.[^.]+$/, "") || "Imagem";

function normalizeSource(src: string): string {
  if (typeof location === "undefined") return src;
  try {
    const url = new URL(src, location.href);
    if (url.origin === location.origin && url.pathname.startsWith("/forge/")) {
      return url.pathname;
    }
  } catch {
    return src;
  }
  return src;
}

function stripObject(object: Serialized): Serialized {
  const copy: Serialized = { ...object };
  if (typeof copy.src === "string") {
    copy.src = normalizeSource(copy.src);
    delete copy.filters;
    delete copy.resizeFilter;
  }
  if (copy.clipPath && typeof copy.clipPath === "object") {
    copy.clipPath = stripObject(copy.clipPath as Serialized);
  }
  if (Array.isArray(copy.objects)) {
    copy.objects = (copy.objects as Serialized[]).map(stripObject);
  }
  return copy;
}

async function enlivenEach(list: readonly Serialized[]) {
  const settled = await Promise.allSettled(
    list.map(async (item) => {
      const [object] = await util.enlivenObjects<FabricObject>([item]);
      if (!object) throw new Error("forge-layer");
      return object;
    }),
  );
  return {
    objects: settled.flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])),
    failed: settled.filter((result) => result.status === "rejected").length,
  };
}

export function createEditorEngine(
  element: HTMLCanvasElement,
  options: EngineOptions,
): EditorEngine {
  config.configure({ textureSize: 4096 });
  FabricObject.ownDefaults = {
    ...FabricObject.ownDefaults,
    borderColor: options.accent,
    cornerColor: options.accent,
    cornerStrokeColor: "#121316",
    cornerStyle: "circle",
    transparentCorners: false,
    cornerSize: 10,
    borderScaleFactor: 1.4,
    padding: 2,
  };

  const canvas = new Canvas(element, {
    width: element.clientWidth || 800,
    height: element.clientHeight || 600,
    preserveObjectStacking: true,
    selectionColor: withAlpha(options.accent, 0.1),
    selectionBorderColor: options.accent,
    selectionLineWidth: 1,
    stopContextMenu: true,
    fireMiddleClick: true,
    enableRetinaScaling: true,
  });

  const history = createHistory();
  const registry: AssetRegistry = new Map();
  const listeners = new Set<() => void>();
  const liveListeners = new Set<() => void>();

  let doc = { w: 800, h: 1000 };
  let tool: ToolId = "select";
  let ink: Ink = { ...INK_DEFAULT };
  let templateId: string | null = null;
  let ready = false;
  let restoring = false;
  let openToken = 0;
  let cropRect: Rect | null = null;
  let drawing: { x: number; y: number; object: FabricObject } | null = null;
  let panning: { x: number; y: number } | null = null;
  let spaceDown = false;
  let writeOnClick = false;
  let hint = "";
  let dirtyTick = 0;
  let counters: Record<string, number> = {};
  let queued = 0;
  let adjustFrame = 0;
  let nudgeTimer: ReturnType<typeof setTimeout> | undefined;
  let state: EditorState = buildState();
  let transforming = false;
  let live: EditorLive = {
    viewport: [1, 0, 0, 1, 0, 0],
    pointer: null,
    selectionBox: null,
    transforming,
  };
  let disposed = false;

  function layers(): FabricObject[] {
    return canvas.getObjects().filter((object) => !isCropRect(object));
  }

  function single(): FabricObject | null {
    const active = canvas.getActiveObject();
    return active && !isCropRect(active) ? active : null;
  }

  function activeImage(): FabricImage | null {
    const object = single();
    return isImage(object) ? object : null;
  }

  function selectionTargets(): FabricObject[] {
    return canvas.getActiveObjects().filter((object) => !isCropRect(object));
  }

  function named(object: FabricObject, name?: string): FabricObject {
    const label = TYPE_LABEL[kindOf(object)];
    counters[label] = (counters[label] ?? 0) + 1;
    object.name = name ?? `${label} ${counters[label]}`;
    object.uid = newUid();
    return object;
  }

  function counted(label: string): string {
    counters[label] = (counters[label] ?? 0) + 1;
    return `${label} ${counters[label]}`;
  }

  function selectionInfo(): SelectionInfo | null {
    const object = single();
    if (!object) return null;
    const multi = object instanceof ActiveSelection;
    const kind = multi ? "multiple" : kindOf(object);
    const text = !multi && isText(object) ? object : null;
    const corner = topLeftOf(object);
    const weight = text ? text.fontWeight : 400;
    return {
      kind,
      left: Math.round(corner.x),
      top: Math.round(corner.y),
      width: Math.round(object.getScaledWidth()),
      height: Math.round(object.getScaledHeight()),
      angle: Math.round(object.angle ?? 0),
      opacity: Math.round((object.opacity ?? 1) * 100),
      blend: object.globalCompositeOperation || "source-over",
      fill: typeof object.fill === "string" && object.fill ? toHex(object.fill) : null,
      stroke: typeof object.stroke === "string" && object.stroke ? toHex(object.stroke) : null,
      strokeWidth: object.strokeWidth ?? 0,
      fontFamily: text?.fontFamily ?? null,
      fontSize: text ? Math.round(text.fontSize) : 0,
      lineHeight: text?.lineHeight ?? 0,
      bold: weight === "bold" || Number(weight) >= 600,
      italic: text?.fontStyle === "italic",
      underline: !!text?.underline,
      align: text
        ? text.textAlign === "center" || text.textAlign === "right"
          ? text.textAlign
          : "left"
        : null,
      adj: !multi && isImage(object) ? adjustOf(object) : null,
      locked: !!object.lockedLayer,
    };
  }

  function usedImages(): ForgeImage[] {
    const found = new Set<ForgeImage>();
    for (const object of layers()) {
      if (isImage(object)) {
        const image = forgeImageOfPath(normalizeSource(object.getSrc()));
        if (image) found.add(image);
      }
    }
    return [...found];
  }

  function buildState(): EditorState {
    const active = canvas.getActiveObjects();
    const rows: LayerRow[] = layers()
      .toReversed()
      .map((object) => ({
        uid: object.uid ?? "",
        name: object.name || "Camada",
        kind: kindOf(object),
        visible: object.visible !== false,
        locked: !!object.lockedLayer,
        selected: active.includes(object),
      }));
    const size = cropRect ? cropRectArea(cropRect) : null;
    return {
      ready,
      tool,
      ink,
      doc,
      zoom: canvas.getZoom(),
      layers: rows,
      selection: selectionInfo(),
      history: { entries: history.entries(), index: history.index() },
      cropSize: size
        ? `${Math.round(size.width - size.strokeWidth)} × ${Math.round(size.height - size.strokeWidth)} px`
        : null,
      hint,
      dirtyTick,
      images: ready ? usedImages() : [],
    };
  }

  function emit() {
    if (queued || disposed) return;
    queued = requestAnimationFrame(() => {
      queued = 0;
      if (disposed) return;
      state = buildState();
      listeners.forEach((listener) => listener());
      emitLive();
    });
  }

  function selectionBox(): EditorLive["selectionBox"] {
    const object = single();
    if (!object || tool !== "select" || !ready) return null;
    const points = object
      .getCoords()
      .map((point) => util.transformPoint(point, canvas.viewportTransform));
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    return {
      left: Math.min(...xs),
      top: Math.min(...ys),
      right: Math.max(...xs),
      bottom: Math.max(...ys),
    };
  }

  function emitLive(pointer?: Point | null) {
    live = {
      viewport: [...canvas.viewportTransform] as Viewport,
      pointer:
        pointer === undefined
          ? live.pointer
          : pointer && { x: Math.round(pointer.x), y: Math.round(pointer.y) },
      selectionBox: selectionBox(),
      transforming,
    };
    liveListeners.forEach((listener) => listener());
  }

  function setTransforming(next: boolean) {
    if (transforming === next) return;
    transforming = next;
    emitLive();
  }

  function setHint(text: string) {
    hint = text;
    emit();
  }

  function setDoc(w: number, h: number) {
    doc = { w, h };
    canvas.clipPath = new Rect({
      left: w / 2,
      top: h / 2,
      width: w,
      height: h,
      absolutePositioned: true,
      strokeWidth: 0,
    });
  }

  function serializeObjects(): Serialized[] {
    return layers().map((object) => stripObject(object.toObject(PROPS) as Serialized));
  }

  function snapshot(label: string) {
    if (restoring || !ready) return;
    history.push({ objects: serializeObjects(), w: doc.w, h: doc.h, label });
    dirtyTick += 1;
    emit();
  }

  async function addObjects(list: readonly Serialized[]) {
    await loadFonts(textFontSpecs(list));
    const { objects, failed } = await enlivenEach(list);
    for (const object of objects) {
      applyLock(object);
      if (isImage(object)) applyAdjust(object);
      canvas.add(object);
    }
    return { count: objects.length, failed };
  }

  async function restore(index: number) {
    const step = history.at(index);
    if (!step || restoring) return;
    restoring = true;
    if (tool === "crop") setTool("select");
    canvas.discardActiveObject();
    canvas.remove(...layers());
    setDoc(step.w, step.h);
    try {
      await addObjects(step.objects);
    } finally {
      restoring = false;
    }
    history.setIndex(index);
    dirtyTick += 1;
    canvas.requestRenderAll();
    emit();
  }

  function fit() {
    const inset = options.fitInsets?.() ?? { top: 40, right: 40, bottom: 40, left: 40 };
    const width = canvas.getWidth();
    const height = canvas.getHeight();
    const areaW = Math.max(40, width - inset.left - inset.right);
    const areaH = Math.max(40, height - inset.top - inset.bottom);
    const zoom = clamp(Math.min(areaW / doc.w, areaH / doc.h), ZOOM_MIN, FIT_MAX);
    canvas.setViewportTransform([
      zoom,
      0,
      0,
      zoom,
      inset.left + (areaW - doc.w * zoom) / 2,
      inset.top + (areaH - doc.h * zoom) / 2,
    ]);
    emitLive();
    emit();
  }

  function actual() {
    canvas.setViewportTransform([
      1,
      0,
      0,
      1,
      (canvas.getWidth() - doc.w) / 2,
      (canvas.getHeight() - doc.h) / 2,
    ]);
    emitLive();
    emit();
  }

  function zoomTo(zoom: number, point?: Point) {
    canvas.zoomToPoint(
      point ?? new Point(canvas.getWidth() / 2, canvas.getHeight() / 2),
      clamp(zoom, ZOOM_MIN, ZOOM_MAX),
    );
    emitLive();
    emit();
  }

  function configureBrush() {
    const brush = new PencilBrush(canvas);
    brush.width = ink.size;
    brush.color =
      tool === "eraser" ? withAlpha(options.accent, 0.55) : withAlpha(ink.color, ink.opacity / 100);
    brush.decimate = 1.5;
    canvas.freeDrawingBrush = brush;
  }

  function startCrop() {
    cancelCrop();
    cropRect = createCropRect(doc, options.accent);
    cropRect.on("scaling", emit);
    cropRect.on("moving", emit);
    canvas.add(cropRect);
    canvas.setActiveObject(cropRect);
  }

  function cancelCrop() {
    if (!cropRect) return;
    canvas.remove(cropRect);
    cropRect = null;
  }

  function applyCrop() {
    if (!cropRect) return;
    const area = cropArea(cropRectArea(cropRect), doc);
    if (!area) {
      setHint("O recorte precisa ficar sobre o documento.");
      return;
    }
    cancelCrop();
    for (const object of layers()) {
      object.set({ left: object.left - area.left, top: object.top - area.top });
      object.setCoords();
    }
    setDoc(area.width, area.height);
    fit();
    snapshot("Recortar documento");
    setTool("select");
  }

  function applyToolMode() {
    canvas.isDrawingMode = tool === "brush" || tool === "eraser";
    if (canvas.isDrawingMode) configureBrush();
    canvas.selection = tool === "select";
    canvas.skipTargetFind = tool !== "select" && tool !== "crop";
    canvas.defaultCursor =
      (
        {
          hand: "grab",
          text: "text",
          picker: "crosshair",
          rect: "crosshair",
          ellipse: "crosshair",
          line: "crosshair",
        } as Partial<Record<ToolId, string>>
      )[tool] ?? "default";
    canvas.hoverCursor = tool === "select" ? "move" : canvas.defaultCursor;
    canvas.setCursor(canvas.defaultCursor);
  }

  function setTool(id: ToolId) {
    if (tool === "crop" && id !== "crop") cancelCrop();
    tool = id;
    applyToolMode();
    if (id !== "select") canvas.discardActiveObject();
    for (const object of layers()) {
      applyLock(object);
      if (id === "crop") object.evented = false;
    }
    if (id === "crop") startCrop();
    hint = id === "select" && writeOnClick ? WRITE_HINT : toolDef(id).hint;
    canvas.requestRenderAll();
    emit();
  }

  function setWriteOnClick(on: boolean) {
    if (writeOnClick === on) return;
    writeOnClick = on;
    if (tool === "select") setHint(on ? WRITE_HINT : toolDef("select").hint);
  }

  function writeOn(info: TPointerEventInfo) {
    const { target } = info;
    if (!writeOnClick || tool !== "select" || spaceDown || transforming) return;
    if (!isText(target) || target.isEditing || target.lockedLayer) return;
    if (canvas.getActiveObject() !== target) return;
    target.enterEditing(info.e);
    target.setCursorByClick(info.e);
    emit();
  }

  function addAtCenter(object: FabricObject, name: string, label: string) {
    named(object, counted(name));
    object.setPositionByOrigin(new Point(doc.w / 2, doc.h / 2), "center", "center");
    canvas.add(object);
    setTool("select");
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    snapshot(label);
  }

  function addShape() {
    const shape = new Rect({
      width: doc.w * 0.3,
      height: doc.h * 0.16,
      fill: ink.color,
      stroke: ink.stroke,
      strokeWidth: ink.strokeWidth,
      strokeUniform: true,
    });
    addAtCenter(shape, "Forma", "Adicionar forma");
  }

  async function addStamp() {
    await loadFonts([fontSpec(STAMP.font)]);
    if (disposed || !ready) return;
    const stamp = new Textbox(STAMP.text, {
      width: doc.w * 0.6,
      fontFamily: STAMP.font,
      fontSize: Math.round(doc.w * 0.07),
      fill: STAMP.color,
      textAlign: "center",
      angle: STAMP.angle,
    });
    addAtCenter(stamp, "Carimbo", "Adicionar carimbo");
  }

  function setFont(object: Textbox, family: string) {
    void loadFonts([fontSpec(family, object.fontWeight, object.fontStyle === "italic")]).then(
      () => {
        object.set("fontFamily", family);
        object.initDimensions();
        object.setCoords();
        canvas.requestRenderAll();
        emit();
      },
    );
  }

  function setInk(key: InkKey, value: string | number, record = true) {
    ink = { ...ink, [key]: value };
    if (canvas.isDrawingMode) configureBrush();
    const targets = selectionTargets().filter((object) => !object.lockedLayer);
    if (targets.length) {
      for (const object of targets) {
        const kind = kindOf(object);
        if (key === "color") {
          if (kind === "line" || kind === "path") object.set("stroke", value);
          else if (kind !== "image") object.set("fill", value);
        }
        if (key === "stroke" && kind !== "path" && kind !== "text" && kind !== "image")
          object.set("stroke", value);
        if (key === "strokeWidth" && kind !== "text" && kind !== "image")
          object.set("strokeWidth", value);
        if (key === "font" && isText(object)) setFont(object, String(value));
        if (key === "fontSize" && isText(object)) object.set("fontSize", value);
      }
      canvas.requestRenderAll();
      if (record) snapshot("Mudar estilo");
    }
    emit();
  }

  function addText(x: number, y: number, text = "Escreva aqui") {
    const textbox = new Textbox(text, {
      width: Math.max(160, ink.fontSize * 7),
      fontFamily: ink.font,
      fontSize: ink.fontSize,
      fill: ink.color,
      lineHeight: 1.16,
    });
    named(textbox);
    placeTopLeft(textbox, x, y);
    canvas.add(textbox);
    setTool("select");
    canvas.setActiveObject(textbox);
    textbox.enterEditing();
    textbox.selectAll();
    snapshot("Adicionar texto");
  }

  function pickColor(event: TPointerEvent) {
    const point = canvas.getViewportPoint(event);
    const scaling = canvas.getRetinaScaling();
    const data = canvas
      .getContext()
      .getImageData(Math.round(point.x * scaling), Math.round(point.y * scaling), 1, 1).data;
    if (data[3] === 0) {
      setHint("Aqui não há cor: é a área transparente do documento.");
      return;
    }
    const hex = `#${[data[0], data[1], data[2]].map((n) => (n ?? 0).toString(16).padStart(2, "0")).join("")}`;
    setInk("color", hex);
    setHint(`Cor ${hex.toUpperCase()} escolhida.`);
  }

  function clientOf(event: TPointerEvent) {
    if ("touches" in event) {
      const touch = event.touches[0] ?? event.changedTouches[0];
      return { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 };
    }
    return { x: event.clientX, y: event.clientY };
  }

  function onDown(info: TPointerEventInfo) {
    const event = info.e;
    const middle = "button" in event && event.button === 1;
    if (spaceDown || tool === "hand" || middle) {
      panning = clientOf(event);
      canvas.setCursor("grabbing");
      return;
    }
    const point = info.scenePoint;
    if (tool === "text") {
      addText(point.x, point.y);
      return;
    }
    if (tool === "picker") {
      pickColor(event);
      return;
    }
    if (tool === "rect" || tool === "ellipse" || tool === "line") {
      const base = { stroke: ink.stroke, strokeWidth: ink.strokeWidth, strokeUniform: true };
      const object =
        tool === "rect"
          ? new Rect({ width: 1, height: 1, fill: ink.color, ...base })
          : tool === "ellipse"
            ? new Ellipse({ rx: 1, ry: 1, fill: ink.color, ...base })
            : new Line([point.x, point.y, point.x, point.y], {
                ...base,
                strokeWidth: Math.max(1, ink.strokeWidth),
                strokeLineCap: "round",
              });
      if (!(object instanceof Line)) placeTopLeft(object, point.x, point.y);
      named(object);
      drawing = { x: point.x, y: point.y, object };
      canvas.add(object);
    }
  }

  function onMove(info: TPointerEventInfo) {
    const point = info.scenePoint;
    emitLive(point);
    if (panning) {
      const client = clientOf(info.e);
      canvas.relativePan(new Point(client.x - panning.x, client.y - panning.y));
      panning = client;
      emitLive();
      return;
    }
    if (!drawing) return;
    const { x, y, object } = drawing;
    if (object instanceof Line) {
      object.set({ x2: point.x, y2: point.y });
    } else if (object instanceof Ellipse) {
      object.set({ rx: Math.abs(point.x - x) / 2, ry: Math.abs(point.y - y) / 2 });
      placeTopLeft(object, Math.min(x, point.x), Math.min(y, point.y));
    } else {
      object.set({ width: Math.abs(point.x - x), height: Math.abs(point.y - y) });
      placeTopLeft(object, Math.min(x, point.x), Math.min(y, point.y));
    }
    object.setCoords();
    canvas.requestRenderAll();
  }

  function onUp() {
    if (panning) {
      panning = null;
      canvas.setCursor(canvas.defaultCursor ?? "default");
      return;
    }
    if (!drawing) return;
    const { object } = drawing;
    const tiny =
      object instanceof Line
        ? Math.hypot(object.x2 - object.x1, object.y2 - object.y1) < 4
        : object.getScaledWidth() < 4 && object.getScaledHeight() < 4;
    if (tiny) {
      const corner = topLeftOf(object);
      if (object instanceof Line) object.set({ x2: object.x1 + 160, y2: object.y1 });
      else if (object instanceof Ellipse) {
        object.set({ rx: 70, ry: 50 });
        placeTopLeft(object, corner.x, corner.y);
      } else {
        object.set({ width: 160, height: 110 });
        placeTopLeft(object, corner.x, corner.y);
      }
    }
    object.setCoords();
    drawing = null;
    canvas.setActiveObject(object);
    canvas.requestRenderAll();
    snapshot(`Adicionar ${TYPE_LABEL[kindOf(object)].toLowerCase()}`);
  }

  function onWheel(info: TPointerEventInfo<WheelEvent>) {
    const event = info.e;
    event.preventDefault();
    event.stopPropagation();
    const delta = wheelPixels(event);
    if (event.shiftKey) {
      canvas.relativePan(new Point(-delta.y, -delta.x));
      emitLive();
      return;
    }
    const speed = event.ctrlKey && event.deltaMode === 0 ? 0.99 : 0.999;
    zoomTo(canvas.getZoom() * speed ** delta.y, canvas.getViewportPoint(event));
  }

  function onPath({ path }: { path: FabricObject }) {
    if (tool === "eraser") {
      path.set({ globalCompositeOperation: "destination-out", stroke: "#000000" });
      named(path, counted("Borracha"));
    } else {
      named(path, counted("Pincel"));
    }
    canvas.requestRenderAll();
    snapshot(tool === "eraser" ? "Borracha" : "Pincel");
  }

  function editable(): FabricObject | null {
    const object = single();
    if (object?.lockedLayer) setHint(LOCKED_HINT);
    return object && !object.lockedLayer ? object : null;
  }

  function transform(label: string, change: (object: FabricObject) => void) {
    const object = editable();
    if (!object) return;
    change(object);
    object.setCoords();
    canvas.requestRenderAll();
    snapshot(label);
  }

  function arrange(label: string, change: (object: FabricObject) => void) {
    const object = single();
    if (!object || object instanceof ActiveSelection) {
      setHint("Escolha uma camada só para mudar a ordem.");
      return;
    }
    change(object);
    canvas.requestRenderAll();
    snapshot(label);
  }

  async function duplicate() {
    const object = single();
    if (!object) return;
    const clone = await object.clone(PROPS);
    canvas.discardActiveObject();
    clone.set({ left: clone.left + 18, top: clone.top + 18 });
    const prepare = (item: FabricObject, source: FabricObject | undefined) => {
      item.name = `${source?.name || item.name || "Camada"} (cópia)`;
      item.uid = newUid();
      item.lockedLayer = false;
      applyLock(item);
      if (isImage(item)) applyAdjust(item);
    };
    if (clone instanceof ActiveSelection) {
      const items = clone.removeAll();
      items.forEach((item) => {
        prepare(item, undefined);
        canvas.add(item);
      });
      canvas.setActiveObject(new ActiveSelection(items, { canvas }));
    } else {
      prepare(clone, object);
      canvas.add(clone);
      canvas.setActiveObject(clone);
    }
    canvas.requestRenderAll();
    snapshot("Duplicar");
  }

  function removeSelection() {
    const targets = selectionTargets().filter((object) => !object.lockedLayer);
    if (!targets.length) {
      if (single()) setHint(LOCKED_HINT);
      return;
    }
    canvas.discardActiveObject();
    canvas.remove(...targets);
    canvas.requestRenderAll();
    snapshot(targets.length > 1 ? `Apagar ${targets.length} camadas` : "Apagar camada");
  }

  function exitTextEditing() {
    const active = canvas.getActiveObject();
    if (active instanceof Textbox && active.isEditing) {
      active.exitEditing();
    }
  }

  function prepareRender() {
    exitTextEditing();
    if (tool === "crop") setTool("select");
    cancelCrop();
    canvas.discardActiveObject();
    canvas.renderAll();
  }

  const commands: Record<EditorCommand, () => void> = {
    undo: () => {
      if (history.index() > 0) void restore(history.index() - 1);
    },
    redo: () => {
      if (history.index() < history.entries().length - 1) void restore(history.index() + 1);
    },
    duplicate: () => void duplicate(),
    remove: removeSelection,
    selectAll: () => {
      if (tool !== "select") setTool("select");
      const objects = layers().filter((object) => object.visible && !object.lockedLayer);
      canvas.discardActiveObject();
      if (objects.length) canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
      canvas.requestRenderAll();
    },
    deselect: () => {
      canvas.discardActiveObject();
      canvas.requestRenderAll();
    },
    crop: () => setTool("crop"),
    applyCrop,
    cancelCrop: () => setTool("select"),
    rotate90: () =>
      transform("Girar 90°", (object) => object.rotate(((object.angle ?? 0) + 90) % 360)),
    flipH: () => transform("Espelhar", (object) => object.set("flipX", !object.flipX)),
    flipV: () => transform("Espelhar", (object) => object.set("flipY", !object.flipY)),
    center: () =>
      transform("Centralizar", (object) =>
        object.setPositionByOrigin(new Point(doc.w / 2, doc.h / 2), "center", "center"),
      ),
    toFront: () => arrange("Trazer para a frente", (object) => canvas.bringObjectToFront(object)),
    forward: () => arrange("Subir camada", (object) => canvas.bringObjectForward(object)),
    backward: () => arrange("Descer camada", (object) => canvas.sendObjectBackwards(object)),
    toBack: () => arrange("Mandar para o fundo", (object) => canvas.sendObjectToBack(object)),
    lock: () => {
      const targets = selectionTargets();
      canvas.discardActiveObject();
      for (const object of targets) {
        object.lockedLayer = !object.lockedLayer;
        applyLock(object);
      }
      canvas.requestRenderAll();
      snapshot("Travar ou destravar");
    },
    visibility: () => {
      const targets = selectionTargets();
      canvas.discardActiveObject();
      for (const object of targets) object.visible = false;
      canvas.requestRenderAll();
      snapshot("Ocultar camada");
    },
    newText: () => addText(doc.w * 0.2, doc.h * 0.4),
    resetAdjust: () => {
      const image = activeImage();
      if (!image) return;
      image.adj = { ...ADJ_DEFAULT };
      applyAdjust(image);
      canvas.requestRenderAll();
      snapshot("Voltar ao original");
    },
    zoomIn: () => zoomTo(canvas.getZoom() * 1.25),
    zoomOut: () => zoomTo(canvas.getZoom() / 1.25),
    fit,
    actual,
  };

  const propSetters: Record<
    PropKey,
    (object: FabricObject, value: number | string | boolean) => void
  > = {
    left: (object, value) => {
      const corner = topLeftOf(object);
      placeTopLeft(object, Number(value), corner.y);
    },
    top: (object, value) => {
      const corner = topLeftOf(object);
      placeTopLeft(object, corner.x, Number(value));
    },
    w: (object, value) => {
      const corner = topLeftOf(object);
      if (isText(object) && Number(value) > 0) object.set("width", Number(value) / object.scaleX);
      else if (Number(value) > 0 && object.width > 0)
        object.set("scaleX", Number(value) / object.width);
      placeTopLeft(object, corner.x, corner.y);
    },
    h: (object, value) => {
      const corner = topLeftOf(object);
      if (Number(value) > 0 && object.height > 0)
        object.set("scaleY", Number(value) / object.height);
      placeTopLeft(object, corner.x, corner.y);
    },
    angle: (object, value) => object.rotate(Number(value)),
    opacity: (object, value) => object.set("opacity", Number(value) / 100),
    blend: (object, value) =>
      object.set("globalCompositeOperation", String(value) as GlobalCompositeOperation),
    fill: (object, value) => object.set("fill", String(value)),
    noFill: (object, value) =>
      object.set("fill", value ? "" : (state.selection?.fill ?? ink.color)),
    stroke: (object, value) => object.set("stroke", String(value)),
    strokeWidth: (object, value) => object.set("strokeWidth", Number(value)),
    fontFamily: (object, value) => {
      if (isText(object)) setFont(object, String(value));
    },
    fontSize: (object, value) => {
      if (Number(value) > 0) object.set("fontSize", Number(value));
    },
    lineHeight: (object, value) => {
      if (Number(value) > 0) object.set("lineHeight", Number(value));
    },
    bold: (object, value) => {
      if (!isText(object)) return;
      object.set("fontWeight", value ? "bold" : "normal");
      setFont(object, object.fontFamily);
    },
    italic: (object, value) => {
      if (!isText(object)) return;
      object.set("fontStyle", value ? "italic" : "normal");
      setFont(object, object.fontFamily);
    },
    underline: (object, value) => object.set("underline", !!value),
    align: (object, value) => object.set("textAlign", String(value)),
  };

  async function open(source: EditorSource, nextTemplateId: string | null = null) {
    const token = ++openToken;
    ready = false;
    cancelCrop();
    canvas.discardActiveObject();
    canvas.remove(...canvas.getObjects());
    counters = {};
    history.reset();
    dirtyTick = 0;
    emit();
    let missing = 0;
    if ("template" in source) {
      templateId = source.template.id;
      const { objects, failed } = await buildTemplate(source.template);
      if (token !== openToken) return { missing: 0 };
      if (!objects.length) throw new Error("forge-template");
      setDoc(source.template.w, source.template.h);
      for (const object of objects) {
        applyLock(object);
        canvas.add(object);
      }
      missing = failed;
    } else if ("design" in source) {
      templateId = source.design.templateId;
      const resolved = await resolveDesignAssets(source.design, options.campaignId, registry);
      if (token !== openToken) return { missing: 0 };
      setDoc(resolved.design.width, resolved.design.height);
      const { failed } = await addObjects(resolved.design.objects);
      if (token !== openToken) return { missing: 0 };
      missing = resolved.missing + failed;
    } else {
      templateId = nextTemplateId;
      const { blobUrl } = await uploadCanvasImage(source.image, registry);
      const element = await loadImageForCanvas(blobUrl);
      if (token !== openToken) return { missing: 0 };
      const k = Math.min(
        1,
        MAX_DOCUMENT_SIDE / Math.max(element.naturalWidth, element.naturalHeight),
      );
      const w = Math.max(1, Math.round(element.naturalWidth * k));
      const h = Math.max(1, Math.round(element.naturalHeight * k));
      setDoc(w, h);
      const image = new FabricImage(element, {
        scaleX: w / element.naturalWidth,
        scaleY: h / element.naturalHeight,
      });
      image.adj = { ...ADJ_DEFAULT };
      named(image, nameFromFile(source.image));
      placeTopLeft(image, 0, 0);
      canvas.add(image);
    }
    ready = true;
    fit();
    const openLabel =
      "template" in source
        ? "Abrir modelo"
        : "design" in source
          ? "Abrir documento"
          : "Abrir imagem";
    history.push({ objects: serializeObjects(), w: doc.w, h: doc.h, label: openLabel });
    setTool("select");
    hint = missing
      ? `${missing} ${missing === 1 ? "imagem não carregou" : "imagens não carregaram"}; o resto do documento está pronto.`
      : writeOnClick
        ? WRITE_HINT
        : "Clique num texto para escolher e clique de novo para editar.";
    emit();
    return { missing };
  }

  async function addImage(file: File) {
    if (!file.type.startsWith("image/")) {
      setHint("Esse arquivo não é uma imagem.");
      return;
    }
    setHint("Enviando a imagem…");
    try {
      const { blobUrl } = await uploadCanvasImage(file, registry);
      const element = await loadImageForCanvas(blobUrl);
      const scale = Math.min(
        1,
        (doc.w * IMAGE_SHARE) / element.naturalWidth,
        (doc.h * IMAGE_SHARE) / element.naturalHeight,
      );
      const image = new FabricImage(element, { scaleX: scale, scaleY: scale });
      named(image, nameFromFile(file));
      image.adj = { ...ADJ_DEFAULT };
      image.setPositionByOrigin(new Point(doc.w / 2, doc.h / 2), "center", "center");
      canvas.add(image);
      setTool("select");
      canvas.setActiveObject(image);
      snapshot("Importar imagem");
      setHint("Imagem adicionada como camada.");
    } catch {
      setHint("Não deu para enviar essa imagem. Confira a conexão e tente de novo.");
    }
  }

  async function replaceSelectedImage(file: File) {
    const image = activeImage();
    if (!image || !file.type.startsWith("image/")) return;
    const box = { w: image.getScaledWidth(), h: image.getScaledHeight() };
    const corner = topLeftOf(image);
    setHint("Enviando a imagem…");
    try {
      const { blobUrl } = await uploadCanvasImage(file, registry);
      const element = await loadImageForCanvas(blobUrl);
      image.setElement(element);
      image.set(coverCrop({ width: element.naturalWidth, height: element.naturalHeight }, box));
      placeTopLeft(image, corner.x, corner.y);
      applyAdjust(image);
      canvas.requestRenderAll();
      snapshot("Substituir imagem");
      setHint("Imagem substituída.");
    } catch {
      setHint("Não deu para enviar essa imagem. Confira a conexão e tente de novo.");
    }
  }

  function currentDesign(): ForgeDesign {
    exitTextEditing();
    return storedDesign(
      { v: 1, width: doc.w, height: doc.h, templateId, objects: serializeObjects() },
      registry,
    );
  }

  canvas.on("mouse:down", onDown);
  canvas.on("mouse:move", onMove);
  canvas.on("mouse:up", onUp);
  canvas.on("mouse:wheel", onWheel);
  canvas.on("path:created", onPath);
  canvas.on("object:modified", (event) => {
    if (isCropRect(event.target)) {
      emit();
      return;
    }
    const target = event.target;
    if (isText(target) && !event.transform) {
      if (target.text.trim()) snapshot("Editar texto");
      return;
    }
    snapshot("Transformar");
  });
  for (const event of ["object:moving", "object:scaling", "object:rotating"] as const) {
    canvas.on(event, () => {
      setTransforming(true);
      emit();
    });
  }
  canvas.on("mouse:up", (info) => {
    writeOn(info);
    setTransforming(false);
  });
  canvas.on("text:editing:exited", ({ target }) => {
    if (target.text.trim()) return;
    queueMicrotask(() => {
      if (!canvas.getObjects().includes(target)) return;
      canvas.remove(target);
      snapshot("Apagar texto vazio");
    });
  });
  canvas.on("text:changed", () => {
    dirtyTick += 1;
    emit();
  });
  canvas.on("selection:created", emit);
  canvas.on("selection:updated", emit);
  canvas.on("selection:cleared", emit);
  canvas.on("object:added", emit);
  canvas.on("object:removed", emit);

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getState: () => state,
    subscribeLive(listener) {
      liveListeners.add(listener);
      return () => liveListeners.delete(listener);
    },
    getLive: () => live,
    open,
    command(id) {
      if (!ready && id !== "fit") return;
      commands[id]();
      emit();
    },
    setTool,
    setWriteOnClick,
    addShape,
    addStamp,
    setInk,
    selectLayer(uid) {
      const object = layers().find((item) => item.uid === uid);
      if (!object) return;
      if (tool !== "select") setTool("select");
      if (object.lockedLayer) {
        object.set({ selectable: true });
        setHint(LOCKED_HINT);
      }
      canvas.setActiveObject(object);
      canvas.requestRenderAll();
      emit();
    },
    toggleLayer(uid, flag) {
      const object = layers().find((item) => item.uid === uid);
      if (!object) return;
      if (flag === "visible") {
        object.visible = !object.visible;
        if (!object.visible) canvas.discardActiveObject();
        snapshot(object.visible ? "Mostrar camada" : "Ocultar camada");
      } else {
        object.lockedLayer = !object.lockedLayer;
        applyLock(object);
        canvas.discardActiveObject();
        snapshot(object.lockedLayer ? "Travar camada" : "Destravar camada");
      }
      canvas.requestRenderAll();
    },
    renameLayer(uid, name) {
      const object = layers().find((item) => item.uid === uid);
      const trimmed = name.trim();
      if (!object || !trimmed || trimmed === object.name) return;
      object.name = trimmed;
      snapshot("Renomear camada");
    },
    setProperty(prop, value) {
      const object = editable();
      if (!object) return;
      propSetters[prop](object, value);
      if (isText(object)) object.initDimensions();
      object.setCoords();
      canvas.requestRenderAll();
      emit();
    },
    commitProperty(label) {
      if (single()) snapshot(label);
    },
    setAdjust(key, value) {
      const image = activeImage();
      if (!image) return;
      image.adj = { ...adjustOf(image), [key]: value };
      cancelAnimationFrame(adjustFrame);
      if (typeof value === "boolean") {
        applyAdjust(image);
        canvas.requestRenderAll();
        snapshot("Filtro");
        return;
      }
      adjustFrame = requestAnimationFrame(() => {
        applyAdjust(image);
        canvas.requestRenderAll();
        emit();
      });
    },
    jump: restore,
    replaceSelectedImage,
    addImage,
    currentDesign,
    projectFile: () => packProject(currentDesign(), registry),
    finishEditing: exitTextEditing,
    editCount: () => dirtyTick,
    async renderImage() {
      prepareRender();
      return renderDocumentImage(canvas, doc);
    },
    async exportAs(format, name) {
      prepareRender();
      return exportDocument(canvas, doc, format, name);
    },
    nudge(dx, dy) {
      const object = editable();
      if (!object) return;
      object.set({ left: object.left + dx, top: object.top + dy });
      object.setCoords();
      canvas.requestRenderAll();
      clearTimeout(nudgeTimer);
      nudgeTimer = setTimeout(() => snapshot("Mover com o teclado"), NUDGE_DELAY);
      emit();
    },
    setSpace(down) {
      if (down === spaceDown) return;
      spaceDown = down;
      if (down) {
        canvas.isDrawingMode = false;
        canvas.selection = false;
        canvas.skipTargetFind = true;
        canvas.defaultCursor = "grab";
        canvas.setCursor("grab");
      } else {
        applyToolMode();
      }
    },
    zoomBy(factor, point) {
      zoomTo(canvas.getZoom() * factor, point ? new Point(point.x, point.y) : undefined);
    },
    panBy(dx, dy) {
      canvas.relativePan(new Point(dx, dy));
      emitLive();
    },
    setHint,
    fit,
    resize(width, height) {
      if (!width || !height) return;
      canvas.setDimensions({ width: Math.round(width), height: Math.round(height) });
      if (ready) fit();
      else canvas.requestRenderAll();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(queued);
      cancelAnimationFrame(adjustFrame);
      clearTimeout(nudgeTimer);
      listeners.clear();
      liveListeners.clear();
      releaseRegistry(registry);
      void canvas.dispose();
    },
  };
}
