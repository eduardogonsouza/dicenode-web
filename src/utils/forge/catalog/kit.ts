import type {
  CircleLayer,
  ForgeImage,
  ImageLayer,
  LineLayer,
  PathLayer,
  RectLayer,
  TemplateLayer,
  TextLayer,
} from "@/types/forge";

export const INK = "#2a2118";
export const PEN = "#1c2a4a";
export const RED = "#9b2a20";
export const PHONE = "Libre Franklin Variable";
export const TYPE = "Courier Prime";
export const OLD = "IM Fell English";
export const SERIF = "Old Standard TT";
export const HAND = "Caveat";
export const MACHINE = "Special Elite";
export const STENCIL = "Saira Stencil One";
export const WEST = "Rye";
export const GOTHIC = "UnifrakturMaguntia";

type TextExtra = Partial<Omit<TextLayer, "text" | "x" | "y" | "w" | "size" | "font" | "name">>;
type ShapeExtra = Partial<Pick<RectLayer, "angle" | "opacity" | "shadow" | "lock">>;
type RectExtra = ShapeExtra & { stroke?: string; sw?: number; rx?: number };

export function bg(image: ForgeImage, w: number, h: number, name: string): ImageLayer {
  return { image, x: 0, y: 0, w, h, name, lock: true };
}

export function solid(w: number, h: number, fill: string, name = "Fundo"): RectLayer {
  return { rect: { x: 0, y: 0, w, h, fill }, name, lock: true };
}

export function txt(
  name: string,
  text: string,
  x: number,
  y: number,
  w: number,
  size: number,
  font: string,
  color: string,
  extra: TextExtra = {},
): TextLayer {
  return { text, x, y, w, size, font, color, name, ...extra };
}

export function box(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  extra: RectExtra = {},
): RectLayer {
  const { stroke, sw, rx, ...rest } = extra;
  return { rect: { x, y, w, h, fill, stroke, sw, rx }, name, ...rest };
}

export function frame(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  stroke: string,
  sw: number,
  extra: ShapeExtra & { rx?: number } = {},
): RectLayer {
  const { rx, ...rest } = extra;
  return { rect: { x, y, w, h, stroke, sw, rx }, name, ...rest };
}

export function ln(
  name: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  sw = 2,
): LineLayer {
  return { line: [x1, y1, x2, y2], stroke, sw, name };
}

export function dot(
  name: string,
  x: number,
  y: number,
  r: number,
  fill: string,
  extra: { stroke?: string; sw?: number; dash?: number[] } & ShapeExtra = {},
): CircleLayer {
  const { stroke, sw, dash, ...rest } = extra;
  return { circle: { x, y, r, fill, stroke, sw, dash }, name, ...rest };
}

export function ring(
  name: string,
  x: number,
  y: number,
  r: number,
  stroke: string,
  sw = 2,
): CircleLayer {
  return { circle: { x, y, r, stroke, sw }, name };
}

export function path(
  name: string,
  d: string,
  stroke: string,
  sw = 3,
  extra: Partial<Pick<PathLayer, "dash" | "angle" | "opacity">> = {},
): PathLayer {
  return { path: d, stroke, sw, name, ...extra };
}

export function pic(
  name: string,
  image: ForgeImage,
  x: number,
  y: number,
  w: number,
  h: number,
  extra: Partial<Pick<ImageLayer, "crop" | "round" | "adj" | "angle" | "opacity" | "shadow">> = {},
): ImageLayer {
  return { image, x, y, w, h, name, ...extra };
}

export function stamp(
  label: string,
  x: number,
  y: number,
  w: number,
  angle: number,
  size = 44,
  color = RED,
): TemplateLayer[] {
  return [
    {
      rect: { x, y, w, h: size + 30, stroke: color, sw: 5, rx: 6 },
      angle,
      opacity: 0.85,
      name: "Moldura do carimbo",
    },
    {
      text: label,
      x,
      y: y + 12,
      w,
      font: STENCIL,
      size,
      color,
      align: "center",
      angle,
      opacity: 0.85,
      name: "Carimbo",
    },
  ];
}

export function barcode(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): PathLayer {
  const pattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 2, 1, 3, 1, 1, 2, 1, 3, 2, 1, 1, 4, 2, 1, 2];
  const unit = w / pattern.reduce((sum, value) => sum + value + 1, 0);
  let cursor = x;
  const parts: string[] = [];
  for (const value of pattern) {
    parts.push(`M ${cursor.toFixed(1)} ${y} v ${h}`);
    cursor += (value + 1) * unit;
  }
  return { path: parts.join(" "), stroke: color, sw: Math.max(1, unit * 1.4), name };
}

export function rules(
  name: string,
  x: number,
  y: number,
  w: number,
  count: number,
  gap: number,
  color: string,
  sw = 1,
): PathLayer {
  const parts = Array.from({ length: count }, (_, index) => `M ${x} ${y + index * gap} h ${w}`);
  return { path: parts.join(" "), stroke: color, sw, name };
}

export function stripes(
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  gap: number,
  color: string,
): PathLayer {
  const slant = h * 0.6;
  const parts: string[] = [];
  for (let offset = 0; offset + slant <= w; offset += gap) {
    parts.push(`M ${x + offset} ${y + h} L ${x + offset + slant} ${y}`);
  }
  return { path: parts.join(" "), stroke: color, sw: gap / 2.2, name };
}
