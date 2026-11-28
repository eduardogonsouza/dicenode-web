import { Rect } from "fabric";
import { placeTopLeft } from "@/utils/forge/editor/layers";

const CROP_NAME = "__crop";
const SHADE = "rgba(8,9,10,0.62)";

export function isCropRect(object: unknown): object is Rect {
  return object instanceof Rect && object.name === CROP_NAME;
}

export function createCropRect(doc: { w: number; h: number }, accent: string): Rect {
  const rect = new Rect({
    width: doc.w * 0.9,
    height: doc.h * 0.9,
    fill: "rgba(0,0,0,0)",
    stroke: accent,
    strokeWidth: 2,
    strokeDashArray: [8, 6],
    strokeUniform: true,
    lockRotation: true,
    excludeFromExport: true,
  });
  placeTopLeft(rect, doc.w * 0.05, doc.h * 0.05);
  rect.name = CROP_NAME;
  rect.setControlsVisibility({ mtr: false });
  const base = rect.render.bind(rect);
  rect.render = (ctx: CanvasRenderingContext2D) => {
    const box = rect.getBoundingRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-1e5, -1e5, 2e5, 2e5);
    ctx.rect(box.left, box.top, box.width, box.height);
    ctx.fillStyle = SHADE;
    ctx.fill("evenodd");
    ctx.restore();
    base(ctx);
  };
  return rect;
}

export function cropRectArea(rect: Rect) {
  const box = rect.getBoundingRect();
  return {
    left: box.left,
    top: box.top,
    width: box.width,
    height: box.height,
    strokeWidth: rect.strokeWidth,
  };
}
