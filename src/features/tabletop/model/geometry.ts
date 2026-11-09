import { clamp } from "@/lib/schema";
import { DOOR_FOG_PADDING, WORLD_HEIGHT, WORLD_WIDTH } from "./limits";
import type { Point, Segment } from "@/types/tabletop";

export function snapValue(value: number, gridSize: number, shouldSnap = true): number {
  return shouldSnap && gridSize > 0 ? Math.round(value / gridSize) * gridSize : value;
}

export function normalizeRotation(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function clampToWorld({ x, y }: Point): Point {
  return { x: clamp(x, 0, WORLD_WIDTH), y: clamp(y, 0, WORLD_HEIGHT) };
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
