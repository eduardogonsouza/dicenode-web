import { clamp } from "@/utils/schema";
import { DOOR_FOG_PADDING, WORLD_HEIGHT, WORLD_WIDTH } from "./limits";
import type { GridKind, Point, Segment, TokenEntity } from "@/types/tabletop";

interface GridShape {
  kind: GridKind;
  size: number;
}

function snapValue(value: number, gridSize: number, shouldSnap = true): number {
  return shouldSnap && gridSize > 0 ? Math.round(value / gridSize) * gridSize : value;
}

export function tokenHeight(token: Pick<TokenEntity, "size" | "height">): number {
  return token.height ?? token.size;
}

export function normalizeRotation(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function clampToWorld({ x, y }: Point): Point {
  return { x: clamp(x, 0, WORLD_WIDTH), y: clamp(y, 0, WORLD_HEIGHT) };
}

function clampAxis(values: number[], delta: number, limit: number): number {
  return clamp(delta, -Math.min(...values), limit - Math.max(...values));
}

export function clampGroupDelta(points: readonly Point[], delta: Point): Point {
  if (points.length === 0) {
    return delta;
  }
  return {
    x: clampAxis(
      points.map((point) => point.x),
      delta.x,
      WORLD_WIDTH,
    ),
    y: clampAxis(
      points.map((point) => point.y),
      delta.y,
      WORLD_HEIGHT,
    ),
  };
}

export function computeDoorFogBounds([start, end]: Segment, padding = DOOR_FOG_PADDING): Segment {
  return [
    clampToWorld({ x: Math.min(start.x, end.x) - padding, y: Math.min(start.y, end.y) - padding }),
    clampToWorld({ x: Math.max(start.x, end.x) + padding, y: Math.max(start.y, end.y) + padding }),
  ];
}

export function snapTokenCenter(point: Point, size: number, gridSize: number): Point {
  const cells = Math.max(1, Math.round(size / gridSize));
  const offset = cells % 2 === 1 ? gridSize / 2 : 0;
  const snap = (value: number) => Math.round((value - offset) / gridSize) * gridSize + offset;
  return clampToWorld({ x: snap(point.x), y: snap(point.y) });
}

interface Axial {
  q: number;
  r: number;
}

function toPattern({ x, y }: Point, kind: GridKind): Point {
  return kind === "hex-flat" ? { x: y, y: -x } : { x, y };
}

function fromPattern({ x, y }: Point, kind: GridKind): Point {
  return kind === "hex-flat" ? { x: -y, y: x } : { x, y };
}

function hexAxial(point: Point, width: number, kind: GridKind): Axial {
  const radius = width / Math.sqrt(3);
  const { x, y } = toPattern(point, kind);
  const q = ((Math.sqrt(3) / 3) * x - y / 3) / radius;
  const r = ((2 / 3) * y) / radius;
  const s = -q - r;
  const rs = Math.round(s);
  let [rq, rr] = [Math.round(q), Math.round(r)];
  const [dq, dr, ds] = [Math.abs(rq - q), Math.abs(rr - r), Math.abs(rs - s)];
  if (dq > dr && dq > ds) {
    rq = -rr - rs;
  } else if (dr > ds) {
    rr = -rq - rs;
  }
  return { q: rq, r: rr };
}

export function hexCenter(point: Point, width: number, kind: GridKind): Point {
  const radius = width / Math.sqrt(3);
  const { q, r } = hexAxial(point, width, kind);
  return clampToWorld(
    fromPattern({ x: radius * Math.sqrt(3) * (q + r / 2), y: radius * 1.5 * r }, kind),
  );
}

export function hexSteps(from: Point, to: Point, width: number, kind: GridKind): number {
  const a = hexAxial(from, width, kind);
  const b = hexAxial(to, width, kind);
  return (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
}

export function snapCellCenter(point: Point, size: number, grid: GridShape): Point {
  return grid.kind === "square"
    ? snapTokenCenter(point, size, grid.size)
    : hexCenter(point, grid.size, grid.kind);
}

export function snapToGrid(point: Point, gridSize: number): Point {
  return clampToWorld({ x: snapValue(point.x, gridSize), y: snapValue(point.y, gridSize) });
}

export function uniqueName(baseName: string, takenNames: Iterable<string>): string {
  const taken = new Set(takenNames);
  if (!taken.has(baseName)) {
    return baseName;
  }
  const numbered = /^(.*\S)\s+(\d+)$/.exec(baseName);
  const stem = numbered?.[1] ?? baseName;
  let suffix = numbered ? Number(numbered[2]) + 1 : 2;
  while (taken.has(`${stem} ${suffix}`)) {
    suffix += 1;
  }
  return `${stem} ${suffix}`;
}
