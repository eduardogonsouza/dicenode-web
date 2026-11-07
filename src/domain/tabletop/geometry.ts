import { clamp } from "@/domain/read";
import { DOOR_FOG_PADDING, WORLD_HEIGHT, WORLD_WIDTH } from "./limits";
import type { Point, Segment } from "./types";

export function snapValue(value: number, gridSize: number, shouldSnap = true): number {
  if (!shouldSnap || !Number.isFinite(value) || !Number.isFinite(gridSize) || gridSize <= 0) {
    return value;
  }
  return Math.round(value / gridSize) * gridSize;
}

export function normalizeRotation(value: number): number {
  const normalized = value % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

export function clampToWorld(point: Point): Point {
  return { x: clamp(point.x, 0, WORLD_WIDTH), y: clamp(point.y, 0, WORLD_HEIGHT) };
}

export function computeDoorFogBounds([start, end]: Segment, padding = DOOR_FOG_PADDING): Segment {
  return [
    clampToWorld({
      x: Math.min(start.x, end.x) - padding,
      y: Math.min(start.y, end.y) - padding,
    }),
    clampToWorld({
      x: Math.max(start.x, end.x) + padding,
      y: Math.max(start.y, end.y) + padding,
    }),
  ];
}
