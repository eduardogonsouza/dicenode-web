import { Circle, FabricImage, Line, Path, Point, Rect, Shadow, Textbox } from "fabric";
import type { FabricObject } from "fabric";
import { ADJ_DEFAULT, applyAdjust } from "@/utils/forge/editor/adjust";
import { fontSpec, loadFonts } from "@/utils/forge/editor/fonts";
import { loadImageForCanvas } from "@/utils/forge/editor/images";
import { coverCrop } from "@/utils/forge/geometry";
import { forgeImagePath } from "@/utils/forge/credits";
import type { ForgeTemplate, LayerKind, TemplateLayer } from "@/types/forge";

const INK = "#2a2118";

export const PROPS = [
  "name",
  "uid",
  "lockedLayer",
  "adj",
  "selectable",
  "evented",
  "hasControls",
  "lockMovementX",
  "lockMovementY",
  "lockScalingX",
  "lockScalingY",
  "lockRotation",
];

export const TYPE_LABEL: Record<LayerKind, string> = {
  text: "Texto",
  rect: "Retângulo",
  ellipse: "Elipse",
  circle: "Círculo",
  line: "Linha",
  path: "Traço",
  image: "Imagem",
  other: "Camada",
};

export const newUid = () => Math.random().toString(36).slice(2, 10);

export function kindOf(object: FabricObject | null | undefined): LayerKind {
  switch (object?.type) {
    case "textbox":
    case "i-text":
    case "itext":
    case "text":
      return "text";
    case "rect":
    case "ellipse":
    case "circle":
    case "line":
    case "path":
    case "image":
      return object.type;
    default:
      return "other";
  }
}

export const isText = (object: FabricObject | null | undefined): object is Textbox =>
  kindOf(object) === "text";

export const isImage = (object: FabricObject | null | undefined): object is FabricImage =>
  kindOf(object) === "image";

export function applyLock(object: FabricObject): void {
  const lock = !!object.lockedLayer;
  object.set({
    selectable: !lock,
    evented: !lock,
    hasControls: !lock,
    lockMovementX: lock,
    lockMovementY: lock,
    lockScalingX: lock,
    lockScalingY: lock,
    lockRotation: lock,
  });
}

export function placeTopLeft(object: FabricObject, x: number, y: number): void {
  object.setPositionByOrigin(new Point(x, y), "left", "top");
  object.setCoords();
}

export function topLeftOf(object: FabricObject): Point {
  return object.getPositionByOrigin("left", "top");
}

function layerFontSpec(layer: TemplateLayer): string | null {
  return "text" in layer ? fontSpec(layer.font, layer.weight ?? 400, !!layer.italic) : null;
}

export async function makeLayer(layer: TemplateLayer): Promise<FabricObject> {
  const common = { angle: layer.angle ?? 0, opacity: layer.opacity ?? 1 };
  let object: FabricObject;
  if ("image" in layer) {
    const element = await loadImageForCanvas(forgeImagePath(layer.image));
    const crop = coverCrop(
      { width: element.naturalWidth, height: element.naturalHeight },
      layer,
      layer.crop,
    );
    const image = new FabricImage(element, { ...crop, ...common });
    if (layer.round) {
      image.clipPath = new Circle({ radius: Math.min(image.width, image.height) / 2 });
    }
    image.adj = { ...ADJ_DEFAULT, ...(layer.adj ?? {}) };
    applyAdjust(image);
    object = image;
    placeTopLeft(object, layer.x, layer.y);
  } else if ("text" in layer) {
    object = new Textbox(layer.text, {
      width: layer.w,
      fontFamily: layer.font,
      fontSize: layer.size,
      fill: layer.color ?? INK,
      textAlign: layer.align ?? "left",
      fontWeight: layer.weight ?? "normal",
      fontStyle: layer.italic ? "italic" : "normal",
      lineHeight: layer.lh ?? 1.16,
      charSpacing: layer.spacing ?? 0,
      linethrough: !!layer.linethrough,
      splitByGrapheme: false,
      ...common,
    });
    placeTopLeft(object, layer.x, layer.y);
  } else if ("rect" in layer) {
    const r = layer.rect;
    object = new Rect({
      width: r.w,
      height: r.h,
      fill: r.fill ?? "",
      stroke: r.stroke ?? null,
      strokeWidth: r.sw ?? 0,
      rx: r.rx ?? 0,
      ry: r.rx ?? 0,
      strokeUniform: true,
      ...common,
    });
    placeTopLeft(object, r.x, r.y);
  } else if ("circle" in layer) {
    const c = layer.circle;
    object = new Circle({
      radius: c.r,
      fill: c.fill ?? "",
      stroke: c.stroke ?? null,
      strokeWidth: c.sw ?? 0,
      strokeDashArray: c.dash ?? null,
      strokeUniform: true,
      ...common,
    });
    placeTopLeft(object, c.x - c.r, c.y - c.r);
  } else if ("line" in layer) {
    object = new Line(layer.line, {
      stroke: layer.stroke,
      strokeWidth: layer.sw ?? 2,
      strokeLineCap: "round",
      strokeUniform: true,
      ...common,
    });
  } else {
    object = new Path(layer.path, {
      fill: "",
      stroke: layer.stroke,
      strokeWidth: layer.sw ?? 3,
      strokeDashArray: layer.dash ?? null,
      strokeLineCap: "round",
      strokeLineJoin: "round",
      strokeUniform: true,
      ...common,
    });
  }
  if (layer.shadow) {
    object.shadow = new Shadow(layer.shadow);
  }
  object.name = layer.name;
  object.uid = newUid();
  object.lockedLayer = !!layer.lock;
  return object;
}

export async function buildTemplate(
  template: ForgeTemplate,
): Promise<{ objects: FabricObject[]; failed: number }> {
  await loadFonts(template.layers.flatMap((layer) => layerFontSpec(layer) ?? []));
  const settled = await Promise.allSettled(template.layers.map(makeLayer));
  return {
    objects: settled.flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])),
    failed: settled.filter((result) => result.status === "rejected").length,
  };
}

export function textFontSpecs(objects: readonly Record<string, unknown>[]): string[] {
  const specs: string[] = [];
  const visit = (object: Record<string, unknown>) => {
    if (typeof object.fontFamily === "string") {
      specs.push(
        fontSpec(
          object.fontFamily,
          (object.fontWeight as string | number | undefined) ?? 400,
          object.fontStyle === "italic",
        ),
      );
    }
    if (Array.isArray(object.objects)) {
      for (const child of object.objects as Record<string, unknown>[]) visit(child);
    }
  };
  objects.forEach(visit);
  return specs;
}
